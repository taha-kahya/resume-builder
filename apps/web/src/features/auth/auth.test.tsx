import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { tokenStore } from '../../shared/api/index.ts';
import { mockApi } from '../../test/mock-api.ts';
import { renderRoute } from '../../test/render-route.tsx';
import { logIn, TEST_USER } from '../../test/session.ts';

const loggedInRoutes = { 'GET /auth/me': { status: 200, body: TEST_USER } };

async function fillIn(email: string, password: string) {
  await userEvent.type(await screen.findByLabelText('Email'), email);
  await userEvent.type(screen.getByLabelText('Password'), password);
}

describe('authentication', () => {
  it('sends logged-out visitors to the login page, then back where they were going', async () => {
    mockApi({
      'POST /auth/login': { status: 200, body: { accessToken: 'new-token' } },
      ...loggedInRoutes,
    });
    const router = renderRoute('/profile');

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    await fillIn('ada@example.com', 'correct horse');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/profile');
    expect(tokenStore.get()).toBe('new-token');
  });

  it('validates the form before calling the API', async () => {
    const fetchMock = mockApi({});
    renderRoute('/login');

    await fillIn('not-an-email', 'short');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByText('must be a valid email address')).toBeInTheDocument();
    expect(screen.getByText('must be at least 8 characters')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows a wrong password as a form error', async () => {
    mockApi({
      'POST /auth/login': {
        status: 401,
        body: { error: 'InvalidCredentials', message: 'Email or password is incorrect.' },
      },
    });
    renderRoute('/login');

    await fillIn('ada@example.com', 'wrong password');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.');
  });

  it('shows a taken email next to the email field when registering', async () => {
    mockApi({
      'POST /auth/register': {
        status: 409,
        body: { error: 'EmailTaken', message: 'An account with this email already exists.' },
      },
    });
    renderRoute('/register');

    await fillIn('ada@example.com', 'correct horse');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByLabelText('Email')).toHaveAccessibleDescription(
      'An account with this email already exists.',
    );
  });

  it('logs out, back to the login page', async () => {
    logIn();
    renderRoute('/documents');

    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }));

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument();
    expect(tokenStore.get()).toBeNull();
  });

  it('keeps logged-in users away from the login page', async () => {
    logIn();
    renderRoute('/login');

    expect(await screen.findByRole('heading', { name: 'Your CVs' })).toBeInTheDocument();
  });
});
