import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderRoute } from '../test/render-route.tsx';

describe('routes', () => {
  it('opens the documents dashboard by default', async () => {
    const router = renderRoute('/');

    expect(await screen.findByRole('heading', { name: 'Your CVs' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/documents');
  });

  it('navigates with the main navigation and marks the current page', async () => {
    renderRoute('/documents');

    await userEvent.click(await screen.findByRole('link', { name: 'Profile' }));

    expect(await screen.findByRole('heading', { name: 'Profile' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveAttribute('aria-current', 'page');
  });

  it('shows a not-found page for unknown paths', async () => {
    renderRoute('/nope');

    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
