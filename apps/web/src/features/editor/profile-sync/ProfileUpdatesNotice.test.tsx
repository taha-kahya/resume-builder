import type { DocumentContent, Profile } from '@resume-builder/core';
import {
  aDocumentContent,
  aDocumentEntry,
  aDocumentPersonal,
  anEntrySection,
  anExperience,
  aProfile,
  aProfileEntry,
} from '@resume-builder/core/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { aDocumentDetails } from '../../../test/documents.ts';
import type { MockRoutes } from '../../../test/mock-api.ts';
import { renderRoute } from '../../../test/render-route.tsx';
import { logIn } from '../../../test/session.ts';

/*
 * The CV copied an experience at version 1 and then retitled it; the profile has
 * since moved the entry to version 2 with a new company and position.
 */
const profileEntry = aProfileEntry('EXPERIENCE', {
  version: 2,
  data: anExperience({ company: 'Acme Inc.', position: 'Staff Engineer' }),
});
const copied = aDocumentEntry('experience', {
  data: anExperience({ position: 'Platform Engineer' }),
  source: { profileEntryId: profileEntry.id, version: 1 },
  overriddenFields: ['position'],
});
const content: DocumentContent = aDocumentContent({
  personal: aDocumentPersonal({ source: { version: 1 } }),
  sections: [anEntrySection('experience', { entries: [copied] })],
});
const revisionsPath = '/documents/doc-1/revisions';

function openEditor(profile: Profile, routes: MockRoutes = {}) {
  const posted: unknown[] = [];
  logIn({
    'GET /documents/doc-1': { status: 200, body: aDocumentDetails({ content }) },
    'GET /profile': { status: 200, body: profile },
    [`POST ${revisionsPath}`]: (body) => {
      posted.push(body);
      return { status: 201, body: {} };
    },
    ...routes,
  });
  renderRoute('/documents/doc-1');
  return { posted };
}

const banner = () => screen.findByText(/Your profile has changed/);
const dialog = () => within(screen.getByRole('dialog', { name: 'Updates from your profile' }));

async function review(profile = aProfile({ entries: [profileEntry] }), routes: MockRoutes = {}) {
  const api = openEditor(profile, routes);
  await banner();
  await userEvent.click(screen.getByRole('button', { name: 'Review updates' }));
  return api;
}

describe('profile updates', () => {
  it('offers updates when the profile changed since the CV copied from it', async () => {
    openEditor(aProfile({ entries: [profileEntry] }));

    expect(await banner()).toHaveTextContent('1 part of this CV can be updated');
  });

  it('stays quiet when the CV is up to date', async () => {
    openEditor(aProfile({ entries: [{ ...profileEntry, version: 1 }] }));

    await screen.findByRole('heading', { name: 'Personal details' });
    expect(screen.queryByText(/Your profile has changed/)).not.toBeInTheDocument();
  });

  it('lists each change, leaving fields edited in this CV unselected', async () => {
    await review();

    const company = dialog().getByRole('checkbox', { name: 'Apply Company from your profile' });
    const position = dialog().getByRole('checkbox', { name: 'Apply Position from your profile' });
    expect(company).toBeChecked();
    expect(position).not.toBeChecked();
    expect(dialog().getByText('Edited in this CV')).toBeInTheDocument();
    const positionRow = within(dialog().getByRole('row', { name: /Position/ }));
    expect(positionRow.getByText('Platform Engineer')).toBeInTheDocument();
    expect(positionRow.getByText('Staff Engineer')).toBeInTheDocument();
  });

  it('tells screen readers which lines a selected change removes and adds', async () => {
    await review();

    const companyRow = dialog().getByRole('row', { name: /Company/ });
    expect(companyRow).toHaveTextContent(/Removed: .+Added: Acme Inc\./);
    // Unselected changes are not marked.
    expect(dialog().getByRole('row', { name: /Position/ })).not.toHaveTextContent('Added:');
  });

  it('saves a backup version, then applies the selected changes as one undoable step', async () => {
    const { posted } = await review();

    await userEvent.click(dialog().getByRole('button', { name: 'Apply 1 change' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    // The backup holds the content from before the updates.
    expect(posted).toEqual([
      { kind: 'AUTO', label: 'Before applying profile updates', snapshot: content },
    ]);
    expect(screen.queryByText(/Your profile has changed/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Undo Apply profile updates/ })).toBeInTheDocument();
  });

  it('can skip the updates without changing the CV or saving a backup', async () => {
    const { posted } = await review();

    await userEvent.click(dialog().getByRole('button', { name: 'Skip these updates' }));

    await waitFor(() => {
      expect(screen.queryByText(/Your profile has changed/)).not.toBeInTheDocument();
    });
    expect(posted).toEqual([]);
  });

  it('changes nothing when the backup version cannot be saved', async () => {
    await review(undefined, { [`POST ${revisionsPath}`]: { status: 500 } });

    await userEvent.click(dialog().getByRole('button', { name: 'Apply 1 change' }));

    expect(await dialog().findByRole('alert')).toHaveTextContent(/nothing changed/);
    expect(screen.getByText(/Your profile has changed/)).toBeInTheDocument();
  });

  it('names entries deleted from the profile, which stay as they are', async () => {
    const otherEntry = aDocumentEntry('experience', {
      data: anExperience({ position: 'Teaching Assistant' }),
      source: { profileEntryId: aProfileEntry('EXPERIENCE').id, version: 1 },
    });
    const withOrphan: DocumentContent = {
      ...content,
      sections: [anEntrySection('experience', { entries: [copied, otherEntry] })],
    };
    logIn({
      'GET /documents/doc-1': { status: 200, body: aDocumentDetails({ content: withOrphan }) },
      'GET /profile': { status: 200, body: aProfile({ entries: [profileEntry] }) },
    });
    renderRoute('/documents/doc-1');
    await banner();

    await userEvent.click(screen.getByRole('button', { name: 'Review updates' }));

    expect(dialog().getByText('No longer in your profile')).toBeInTheDocument();
    expect(dialog().getByText('Teaching Assistant')).toBeInTheDocument();
  });
});
