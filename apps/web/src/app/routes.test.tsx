import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderRoute } from '../test/render-route.tsx';
import { logIn, TEST_USER } from '../test/session.ts';

describe('routes', () => {
  it('opens the documents dashboard by default', async () => {
    logIn();
    const router = renderRoute('/');

    expect(await screen.findByRole('heading', { name: 'Your CVs' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/documents');
  });

  it('navigates with the main navigation and marks the current page', async () => {
    logIn();
    renderRoute('/documents');

    await userEvent.click(await screen.findByRole('link', { name: 'Profile' }));

    expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute('aria-current', 'page');
  });

  it('names the browser tab after the current page', async () => {
    logIn();
    renderRoute('/documents');

    await screen.findByRole('heading', { name: 'Your CVs' });
    expect(document.title).toBe('Your CVs · Resume Builder');
    await userEvent.click(screen.getByRole('link', { name: 'Profile' }));
    await screen.findByRole('heading', { name: 'Profile' });
    expect(document.title).toBe('Profile · Resume Builder');
  });

  it('shows the logged-in account', async () => {
    logIn();
    renderRoute('/documents');

    expect(await screen.findByText(TEST_USER.email)).toBeInTheDocument();
  });

  it('shows a not-found page for unknown paths', async () => {
    renderRoute('/nope');

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
