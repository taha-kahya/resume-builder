import {
  aDocumentContent,
  aDocumentEntry,
  aDocumentPersonal,
  anEntrySection,
  anExperience,
  aPersonalInfo,
  aSummarySection,
} from '@resume-builder/core/testing';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { aDocumentDetails } from '../../../test/documents.ts';
import { renderRoute } from '../../../test/render-route.tsx';
import { logIn } from '../../../test/session.ts';

const intern = aDocumentEntry('experience', {
  data: anExperience({ position: 'Intern', company: 'Acme' }),
});
const experience = anEntrySection('experience', { title: 'Experience', entries: [intern] });
const summary = aSummarySection({ title: 'Summary', text: 'Builds things.' });
const content = aDocumentContent({
  personal: aDocumentPersonal({ data: aPersonalInfo({ fullName: 'Ada Lovelace' }) }),
  sections: [summary, experience],
});

async function openEditor() {
  logIn({ 'GET /documents/doc-1': { status: 200, body: aDocumentDetails({ content }) } });
  renderRoute('/documents/doc-1');
  await screen.findByRole('navigation', { name: 'Sections' });
}

const rail = () => within(screen.getByRole('navigation', { name: 'Sections' }));
const panel = () => within(screen.getByRole('region', { name: 'Edit' }));

describe('editor panels', () => {
  it('starts with the personal details and edits them', async () => {
    await openEditor();

    const name = screen.getByLabelText('Full name');
    expect(name).toHaveValue('Ada Lovelace');
    await userEvent.clear(name);
    await userEvent.type(name, 'Grace Hopper');

    expect(name).toHaveValue('Grace Hopper');
  });

  it('keeps a half-typed email as a draft with an error, without breaking', async () => {
    await openEditor();

    const email = screen.getByLabelText('Email');
    await userEvent.clear(email);
    await userEvent.type(email, 'grace@');

    expect(email).toHaveValue('grace@');
    expect(email).toHaveAccessibleDescription('must be a valid email address');

    await userEvent.type(email, 'navy.mil');
    expect(email).not.toHaveAccessibleDescription();
  });

  it('switches to a section from the rail', async () => {
    await openEditor();

    await userEvent.click(rail().getByRole('button', { name: 'Summary' }));

    expect(rail().getByRole('button', { name: 'Summary' })).toHaveAttribute('aria-current', 'true');
    expect(panel().getByLabelText('Summary')).toHaveValue('Builds things.');
  });

  it('renames a section, and the rail follows', async () => {
    await openEditor();
    await userEvent.click(rail().getByRole('button', { name: 'Summary' }));

    const title = panel().getByLabelText('Section title');
    await userEvent.clear(title);
    await userEvent.type(title, 'Profile');

    expect(rail().getByRole('button', { name: 'Profile' })).toBeInTheDocument();
  });

  it('edits, adds and removes entries', async () => {
    await openEditor();
    await userEvent.click(rail().getByRole('button', { name: 'Experience' }));

    await userEvent.click(panel().getByText('Intern'));
    const position = panel().getByLabelText('Position');
    await userEvent.type(position, ' Engineer');
    expect(panel().getByText('Intern Engineer')).toBeInTheDocument();

    await userEvent.click(panel().getByRole('button', { name: 'Add experience' }));
    expect(panel().getByText('Untitled position')).toBeInTheDocument();

    await userEvent.click(panel().getByRole('button', { name: 'Remove Intern Engineer' }));
    expect(panel().queryByText('Intern Engineer')).not.toBeInTheDocument();
  });

  it('hides and shows a section', async () => {
    await openEditor();

    await userEvent.click(rail().getByRole('button', { name: 'Hide Experience' }));

    expect(rail().getByRole('button', { name: 'Show Experience' })).toBeInTheDocument();
  });

  it('edits the application, and the top bar follows', async () => {
    await openEditor();
    await userEvent.click(rail().getByRole('button', { name: 'Application' }));

    await userEvent.type(panel().getByLabelText('Target company'), 'Spotify');
    await userEvent.type(panel().getByLabelText('Target role'), 'Backend Intern');

    expect(screen.getByRole('banner')).toHaveTextContent('Spotify · Backend Intern');
  });
});
