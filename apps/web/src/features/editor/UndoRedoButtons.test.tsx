import { aDocumentContent, aDocumentPersonal, aPersonalInfo } from '@resume-builder/core/testing';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { aDocumentDetails } from '../../test/documents.ts';
import { renderRoute } from '../../test/render-route.tsx';
import { logIn } from '../../test/session.ts';

const content = aDocumentContent({
  personal: aDocumentPersonal({ data: aPersonalInfo({ fullName: 'Ada', headline: 'Engineer' }) }),
});

async function openEditor() {
  logIn({ 'GET /documents/doc-1': { status: 200, body: aDocumentDetails({ content }) } });
  renderRoute('/documents/doc-1');
  return screen.findByLabelText('Full name');
}

describe('undo and redo', () => {
  it('start disabled', async () => {
    await openEditor();

    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled();
  });

  it('undo a whole typed word with the button, which names the edit, and redo it', async () => {
    const name = await openEditor();
    await userEvent.type(name, ' Lovelace');

    await userEvent.click(screen.getByRole('button', { name: /^Undo Edit full name/ }));
    expect(name).toHaveValue('Ada');

    await userEvent.click(screen.getByRole('button', { name: /^Redo Edit full name/ }));
    expect(name).toHaveValue('Ada Lovelace');
  });

  it('work with keyboard shortcuts, even while typing in a field', async () => {
    const name = await openEditor();
    await userEvent.type(name, ' Lovelace');

    await userEvent.keyboard('{Control>}z{/Control}');
    expect(name).toHaveValue('Ada');

    await userEvent.keyboard('{Control>}{Shift>}z{/Shift}{/Control}');
    expect(name).toHaveValue('Ada Lovelace');

    await userEvent.keyboard('{Control>}z{/Control}');
    await userEvent.keyboard('{Control>}y{/Control}');
    expect(name).toHaveValue('Ada Lovelace');
  });

  it('keep edits of different fields as separate steps', async () => {
    const name = await openEditor();
    await userEvent.type(name, '!');
    await userEvent.type(screen.getByLabelText('Headline'), '!');

    await userEvent.keyboard('{Control>}z{/Control}');

    expect(screen.getByLabelText('Headline')).toHaveValue('Engineer');
    expect(name).toHaveValue('Ada!');
  });
});
