import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { aDocumentDetails } from '../../test/documents.ts';
import { renderRoute } from '../../test/render-route.tsx';
import { logIn } from '../../test/session.ts';

const original = aDocumentDetails({ id: 'doc-1', title: 'Backend CV' });
const copy = aDocumentDetails({ id: 'doc-2', title: 'Copy of Backend CV' });

describe('duplicating from the editor', () => {
  it('copies the CV and opens the copy', async () => {
    logIn({
      'GET /documents/doc-1': { status: 200, body: original },
      'POST /documents/doc-1/duplicate': { status: 201, body: copy },
      'GET /documents/doc-2': { status: 200, body: copy },
    });
    const router = renderRoute('/documents/doc-1');

    await userEvent.click(await screen.findByRole('button', { name: 'Duplicate CV' }));

    expect(await screen.findByRole('heading', { name: 'Copy of Backend CV' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/documents/doc-2');
  });

  it('waits until the changes are saved, because the server copies what is saved', async () => {
    logIn({ 'GET /documents/doc-1': { status: 200, body: original } });
    renderRoute('/documents/doc-1');

    await userEvent.type(await screen.findByLabelText('Full name'), ' Jr');

    expect(screen.getByRole('button', { name: 'Duplicate CV (after saving)' })).toBeDisabled();
  });
});
