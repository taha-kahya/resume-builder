import {
  aDocumentContent,
  aDocumentEntry,
  anEntrySection,
  anExperience,
  aSummarySection,
} from '@resume-builder/core/testing';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { aDocumentDetails } from '../../../test/documents.ts';
import { renderRoute } from '../../../test/render-route.tsx';
import { logIn } from '../../../test/session.ts';

const incomplete = aDocumentEntry('experience', {
  data: anExperience({ position: '', company: 'Acme' }),
});
const experience = anEntrySection('experience', { title: 'Experience', entries: [incomplete] });
const projects = anEntrySection('projects', { title: 'Projects', entries: [] });

async function openEditor(content = aDocumentContent({ sections: [experience, projects] })) {
  logIn({ 'GET /documents/doc-1': { status: 200, body: aDocumentDetails({ content }) } });
  renderRoute('/documents/doc-1');
  await screen.findByRole('navigation', { name: 'Sections' });
}

const panel = () => within(screen.getByRole('region', { name: 'Edit' }));

describe('findings panel', () => {
  it('counts the findings in the top bar and lists them', async () => {
    await openEditor();

    await userEvent.click(screen.getByRole('button', { name: '1 error, 1 warning' }));

    expect(panel().getByRole('heading', { name: 'Checks' })).toBeInTheDocument();
    expect(
      panel()
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      'Experience, entry 1: Position is missing.',
      'Projects is shown but has no entries. Add one, or hide the section.',
    ]);
  });

  it('jumps to the field of a finding, opening its entry', async () => {
    await openEditor();
    await userEvent.click(screen.getByRole('button', { name: '1 error, 1 warning' }));

    await userEvent.click(panel().getByRole('button', { name: /Position is missing/ }));

    const position = panel().getByLabelText('Position');
    expect(position).toHaveFocus();
    expect(position).toBeVisible();
  });

  it('updates as the document is edited', async () => {
    await openEditor();
    await userEvent.click(screen.getByRole('button', { name: '1 error, 1 warning' }));
    await userEvent.click(panel().getByRole('button', { name: /Position is missing/ }));

    await userEvent.type(panel().getByLabelText('Position'), 'Intern');

    expect(screen.getByRole('button', { name: '1 warning' })).toBeInTheDocument();
  });

  it('says so when there is nothing to fix', async () => {
    await openEditor(aDocumentContent({ sections: [aSummarySection()] }));

    await userEvent.click(screen.getByRole('button', { name: 'No problems' }));

    expect(panel().getByText(/No problems found/)).toBeInTheDocument();
  });
});
