import {
  aPersonalInfo,
  aProfileEntry,
  anExperience,
  aSkillGroup,
} from '@resume-builder/core/testing';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { aDocumentDetails } from '../../../test/documents.ts';
import type { MockRoutes } from '../../../test/mock-api.ts';
import { renderRoute } from '../../../test/render-route.tsx';
import { logIn } from '../../../test/session.ts';

const intern = aProfileEntry('EXPERIENCE', { data: anExperience({ position: 'Intern' }) });
const languages = aProfileEntry('SKILL_GROUP', { data: aSkillGroup({ name: 'Languages' }) });

function withProfile(entries = [intern, languages], routes: MockRoutes = {}) {
  let created: unknown;
  logIn({
    'GET /profile': {
      status: 200,
      body: { personal: aPersonalInfo(), personalVersion: 1, entries },
    },
    'POST /documents': (body) => {
      created = body;
      return { status: 201, body: aDocumentDetails({ id: 'doc-1' }) };
    },
    'GET /documents/doc-1': { status: 200, body: aDocumentDetails({ id: 'doc-1' }) },
    ...routes,
  });
  return { created: () => created };
}

describe('new CV wizard', () => {
  it('is opened from the dashboard', async () => {
    withProfile();
    renderRoute('/documents');

    await userEvent.click(await screen.findByRole('link', { name: 'New CV' }));

    expect(await screen.findByRole('heading', { name: 'Name and template' })).toBeInTheDocument();
  });

  it('creates a CV from a title, a template, the chosen entries and the application, then opens it', async () => {
    const api = withProfile();
    const router = renderRoute('/documents/new');

    await userEvent.type(await screen.findByLabelText('Title'), 'Backend CV');
    await userEvent.click(screen.getByRole('radio', { name: /Sidebar/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByRole('checkbox', { name: /Intern/ })).toBeChecked();
    await userEvent.click(screen.getByRole('checkbox', { name: /Languages/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    await userEvent.type(screen.getByLabelText('Target company'), 'Spotify');
    await userEvent.type(screen.getByLabelText('Target role'), 'Backend Intern');
    await userEvent.click(screen.getByRole('button', { name: 'Create CV' }));

    await screen.findByRole('heading', { name: 'Backend CV' });
    expect(router.state.location.pathname).toBe('/documents/doc-1');
    expect(api.created()).toEqual({
      title: 'Backend CV',
      layout: 'two-column',
      profileEntryIds: [intern.id],
      application: { company: 'Spotify', role: 'Backend Intern', notes: '' },
    });
  });

  it('moves focus to the heading of each new step, so screen readers announce it', async () => {
    withProfile();
    renderRoute('/documents/new');

    await userEvent.type(await screen.findByLabelText('Title'), 'Backend CV');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByRole('heading', { name: 'Choose entries' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: 'Name and template' })).toHaveFocus();
  });

  it('needs a title before moving on', async () => {
    withProfile();
    renderRoute('/documents/new');

    await userEvent.click(await screen.findByRole('button', { name: 'Next' }));

    expect(screen.getByLabelText('Title')).toBeInvalid();
    expect(screen.getByRole('heading', { name: 'Name and template' })).toBeInTheDocument();
  });

  it('selects and deselects all entries of a kind', async () => {
    withProfile();
    renderRoute('/documents/new');
    await userEvent.type(await screen.findByLabelText('Title'), 'CV');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    await userEvent.click(screen.getByRole('button', { name: 'Deselect all experience' }));
    expect(screen.getByRole('checkbox', { name: /Intern/ })).not.toBeChecked();

    await userEvent.click(screen.getByRole('button', { name: 'Select all experience' }));
    expect(screen.getByRole('checkbox', { name: /Intern/ })).toBeChecked();
  });

  it('can create an empty CV when the profile has no entries', async () => {
    const api = withProfile([]);
    renderRoute('/documents/new');

    await userEvent.type(await screen.findByLabelText('Title'), 'Blank');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('link', { name: 'add entries to your profile' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    await userEvent.click(screen.getByRole('button', { name: 'Create CV' }));

    await screen.findByRole('heading', { name: 'Backend CV' });
    expect(api.created()).toMatchObject({ profileEntryIds: [] });
  });
});
