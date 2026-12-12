import {
  aPersonalInfo,
  aProfileEntry,
  anExperience,
  aSkillGroup,
} from '@resume-builder/core/testing';
import type { ProfileEntry } from '@resume-builder/core';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderRoute } from '../../../test/render-route.tsx';
import { logIn } from '../../../test/session.ts';
import type { MockRoutes } from '../../../test/mock-api.ts';

const withEntries = (entries: ProfileEntry[], routes: MockRoutes = {}) =>
  logIn({
    'GET /profile': {
      status: 200,
      body: { personal: aPersonalInfo(), personalVersion: 1, entries },
    },
    ...routes,
  });

const section = async (name: string) => within(await screen.findByRole('region', { name }));

describe('profile page: entries', () => {
  it('lists entries of each kind in order, with a summary', async () => {
    withEntries([
      aProfileEntry('EXPERIENCE', {
        position: 1,
        data: anExperience({ position: 'Lead', company: 'Initech' }),
      }),
      aProfileEntry('EXPERIENCE', { position: 0, data: anExperience({ position: 'Intern' }) }),
      aProfileEntry('SKILL_GROUP', { data: aSkillGroup({ skills: ['Go', 'SQL'] }) }),
    ]);
    renderRoute('/profile');

    const experience = await section('Experience');
    const titles = experience
      .getAllByRole('listitem')
      .map((item) => item.querySelector('p')?.textContent);
    expect(titles).toEqual(['Intern', 'Lead']);
    expect(experience.getByText('Initech · Istanbul')).toBeInTheDocument();
    expect(screen.getByText('Go, SQL')).toBeInTheDocument();
    expect(screen.getByText('No project entries yet.')).toBeInTheDocument();
  });

  it('adds an entry', async () => {
    let sent: unknown;
    withEntries([], {
      'POST /profile/entries': (body) => {
        sent = body;
        return {
          status: 201,
          body: aProfileEntry('SKILL_GROUP', {
            data: aSkillGroup({ name: 'Languages', skills: ['Go', 'Rust'] }),
          }),
        };
      },
    });
    renderRoute('/profile');

    await userEvent.click(await screen.findByRole('button', { name: 'Add skill group' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Group' }), 'Languages');
    // The section itself is also labelled "Skills"; ask for the input.
    await userEvent.type(screen.getByRole('textbox', { name: 'Skills' }), 'Go, Rust,');
    await userEvent.click(screen.getByRole('button', { name: 'Add skill group' }));

    expect(await screen.findByText('Go, Rust')).toBeInTheDocument();
    expect(sent).toEqual({
      kind: 'SKILL_GROUP',
      data: { name: 'Languages', skills: ['Go', 'Rust'] },
    });
  });

  it('edits an entry, including its dates and highlights', async () => {
    const entry = aProfileEntry('EXPERIENCE', {
      data: anExperience({ position: 'Intern', highlights: [] }),
    });
    let sent: unknown;
    withEntries([entry], {
      [`PATCH /profile/entries/${entry.id}`]: (body) => {
        sent = body;
        const { data } = body as { data: ProfileEntry['data'] };
        return { status: 200, body: { ...entry, data, version: 2 } };
      },
    });
    renderRoute('/profile');

    await userEvent.click(await screen.findByRole('button', { name: 'Edit Intern' }));
    await userEvent.type(screen.getByLabelText('Dates start'), '2024-06');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Present' }));
    await userEvent.type(screen.getByLabelText('Highlights'), 'Shipped auth{Enter}Wrote tests');
    await userEvent.click((await section('Experience')).getByRole('button', { name: 'Save' }));

    expect(await screen.findByText(/Jun 2024 – Present/)).toBeInTheDocument();
    expect(sent).toMatchObject({
      data: {
        period: { start: '2024-06', end: 'present' },
        highlights: ['Shipped auth', 'Wrote tests'],
      },
    });
  });

  it('validates an entry before saving', async () => {
    withEntries([]);
    renderRoute('/profile');

    await userEvent.click(await screen.findByRole('button', { name: 'Add project' }));
    await userEvent.type(screen.getByLabelText('URL'), 'not a url');
    await userEvent.click(screen.getByRole('button', { name: 'Add project' }));

    expect(await screen.findByLabelText('URL')).toBeInvalid();
  });

  it('moves an entry down', async () => {
    const first = aProfileEntry('EXPERIENCE', {
      position: 0,
      data: anExperience({ position: 'First' }),
    });
    const second = aProfileEntry('EXPERIENCE', {
      position: 1,
      data: anExperience({ position: 'Second' }),
    });
    let sent: unknown;
    withEntries([first, second], {
      'PUT /profile/entries/order': (body) => {
        sent = body;
        return {
          status: 200,
          body: [
            { ...second, position: 0 },
            { ...first, position: 1 },
          ],
        };
      },
    });
    renderRoute('/profile');

    expect(await screen.findByRole('button', { name: 'Move First up' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Move First down' }));

    expect(await screen.findByRole('button', { name: 'Move First up' })).toBeEnabled();
    expect(sent).toEqual({ kind: 'EXPERIENCE', ids: [second.id, first.id] });
  });

  it('deletes an entry after confirmation', async () => {
    const entry = aProfileEntry('EXPERIENCE', { data: anExperience({ position: 'Intern' }) });
    let deleted = false;
    withEntries([entry], {
      [`DELETE /profile/entries/${entry.id}`]: () => {
        deleted = true;
        return { status: 204 };
      },
    });
    renderRoute('/profile');

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Intern' }));
    expect(screen.getByText('Delete this entry?')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(deleted).toBe(true);
  });
});
