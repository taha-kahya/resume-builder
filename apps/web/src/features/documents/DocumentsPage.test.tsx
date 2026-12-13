import { documentIdSchema, type DocumentSummary } from '@resume-builder/core';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderRoute } from '../../test/render-route.tsx';
import { logIn } from '../../test/session.ts';

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const summary = ({
  id = 'doc-1',
  ...overrides
}: Partial<Omit<DocumentSummary, 'id'>> & { id?: string }): DocumentSummary => ({
  id: documentIdSchema.parse(id),
  title: 'Backend CV',
  application: { company: '', role: '' },
  layout: 'single-column',
  updatedAt: minutesAgo(5),
  ...overrides,
});

describe('documents dashboard', () => {
  it('lists CVs with their application and when they were edited', async () => {
    logIn({
      'GET /documents': {
        status: 200,
        body: [
          summary({ application: { company: 'Spotify', role: 'Backend Intern' } }),
          summary({ id: 'doc-2', title: 'General', updatedAt: minutesAgo(3 * 60) }),
        ],
      },
    });
    renderRoute('/documents');

    const cards = await screen.findAllByRole('listitem');
    expect(within(cards[0]!).getByRole('heading')).toHaveTextContent('Backend CV');
    expect(within(cards[0]!).getByText('Spotify · Backend Intern')).toBeInTheDocument();
    expect(within(cards[0]!).getByText('Edited 5 minutes ago')).toBeInTheDocument();
    expect(within(cards[1]!).getByText('Edited 3 hours ago')).toBeInTheDocument();
  });

  it('shows an empty state without CVs, pointing to the profile', async () => {
    logIn({ 'GET /documents': { status: 200, body: [] } });
    renderRoute('/documents');

    expect(await screen.findByRole('heading', { name: 'No CVs yet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to your profile' })).toHaveAttribute(
      'href',
      '/profile',
    );
  });

  it('can try again after the CVs failed to load', async () => {
    let failing = true;
    logIn({
      'GET /documents': () =>
        failing ? { status: 500 } : { status: 200, body: [summary({ title: 'General' })] },
    });
    renderRoute('/documents');

    // The query retries a server error once before giving up.
    const alert = await screen.findByRole('alert', {}, { timeout: 3000 });
    expect(alert).toHaveTextContent("Couldn't load your CVs");
    failing = false;
    await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { name: 'General' })).toBeInTheDocument();
  });

  it('deletes a CV after confirmation', async () => {
    let deleted = false;
    logIn({
      'GET /documents': { status: 200, body: [summary({})] },
      'DELETE /documents/doc-1': () => {
        deleted = true;
        return { status: 204 };
      },
    });
    renderRoute('/documents');

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Backend CV' }));
    await userEvent.click(
      within(screen.getByRole('group', { name: 'Delete this CV?' })).getByRole('button', {
        name: 'Delete',
      }),
    );

    expect(await screen.findByRole('heading', { name: 'No CVs yet' })).toBeInTheDocument();
    expect(deleted).toBe(true);
  });

  it('duplicates a CV and shows the copy', async () => {
    let documents = [summary({})];
    logIn({
      'GET /documents': () => ({ status: 200, body: documents }),
      'POST /documents/doc-1/duplicate': () => {
        documents = [summary({ id: 'doc-2', title: 'Copy of Backend CV' }), ...documents];
        return { status: 201, body: {} };
      },
    });
    renderRoute('/documents');

    await userEvent.click(await screen.findByRole('button', { name: 'Duplicate Backend CV' }));

    expect(await screen.findByRole('link', { name: 'Copy of Backend CV' })).toBeInTheDocument();
  });

  it('says so when duplicating fails', async () => {
    logIn({
      'GET /documents': { status: 200, body: [summary({})] },
      'POST /documents/doc-1/duplicate': { status: 500 },
    });
    renderRoute('/documents');

    await userEvent.click(await screen.findByRole('button', { name: 'Duplicate Backend CV' }));

    expect(await screen.findByRole('alert')).toHaveTextContent("Couldn't duplicate the CV");
  });
});
