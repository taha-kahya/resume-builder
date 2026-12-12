import { emptyPersonalInfo } from '@resume-builder/core';
import { aPersonalInfo } from '@resume-builder/core/testing';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderRoute } from '../../test/render-route.tsx';
import { logIn } from '../../test/session.ts';

const profileWith = (personal = aPersonalInfo()) => ({
  'GET /profile': { status: 200, body: { personal, personalVersion: 1, entries: [] } },
});

describe('profile page: personal details', () => {
  it('shows the saved details', async () => {
    logIn(profileWith());
    renderRoute('/profile');

    expect(await screen.findByLabelText('Full name')).toHaveValue('Ada Lovelace');
    expect(screen.getByLabelText('Link 1 URL')).toHaveValue('https://github.com/ada');
  });

  it('saves changes', async () => {
    let saved: unknown;
    logIn({
      ...profileWith(emptyPersonalInfo()),
      'PUT /profile/personal': (body) => {
        saved = body;
        return { status: 200, body: { personal: body, personalVersion: 2 } };
      },
    });
    renderRoute('/profile');

    await userEvent.type(await screen.findByLabelText('Full name'), 'Grace Hopper');
    await userEvent.click(screen.getByRole('button', { name: 'Add link' }));
    await userEvent.type(screen.getByLabelText('Link 1 label'), 'Site');
    await userEvent.type(screen.getByLabelText('Link 1 URL'), 'https://grace.dev');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Saved');
    expect(saved).toEqual({
      ...emptyPersonalInfo(),
      fullName: 'Grace Hopper',
      links: [{ label: 'Site', url: 'https://grace.dev' }],
    });
  });

  it('shows invalid values next to their field instead of saving', async () => {
    const fetchMock = logIn(profileWith());
    renderRoute('/profile');

    const email = await screen.findByLabelText('Email');
    await userEvent.clear(email);
    await userEvent.type(email, 'not-an-email');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(email).toBeInvalid();
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining('/profile/personal'),
      expect.anything(),
    );
  });

  it('can only save after a change', async () => {
    logIn(profileWith());
    renderRoute('/profile');

    expect(await screen.findByRole('button', { name: 'Save' })).toBeDisabled();
  });
});
