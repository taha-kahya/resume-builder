import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { aDocumentContent } from '@resume-builder/core/testing';
import { describe, expect, it } from 'vitest';

import { aDocumentDetails } from '../../test/documents.ts';
import { renderRoute } from '../../test/render-route.tsx';
import { logIn } from '../../test/session.ts';

const document = aDocumentDetails({
  title: 'Backend CV',
  content: aDocumentContent({
    application: { company: 'Spotify', role: 'Backend Intern', notes: '' },
  }),
});

describe('editor page', () => {
  it('opens a CV from the dashboard', async () => {
    logIn({
      'GET /documents': {
        status: 200,
        body: [
          {
            id: document.id,
            title: document.title,
            application: { company: 'Spotify', role: 'Backend Intern' },
            layout: 'single-column',
            updatedAt: document.updatedAt,
          },
        ],
      },
      'GET /documents/doc-1': { status: 200, body: document },
    });
    const router = renderRoute('/documents');

    await userEvent.click(await screen.findByRole('link', { name: 'Backend CV' }));

    expect(await screen.findByRole('heading', { name: 'Backend CV' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/documents/doc-1');
  });

  it('shows the application and the sections of the document', async () => {
    logIn({ 'GET /documents/doc-1': { status: 200, body: document } });
    renderRoute('/documents/doc-1');

    expect(await screen.findByText('Spotify · Backend Intern')).toBeInTheDocument();
    const sections = within(screen.getByRole('navigation', { name: 'Sections' }));
    expect(sections.getAllByRole('listitem').map((item) => item.textContent)).toEqual(
      document.content.sections.map((section) => section.title),
    );
  });

  it('says so when the CV does not exist', async () => {
    logIn({
      'GET /documents/missing': {
        status: 404,
        body: { error: 'NotFound', message: 'Document not found.' },
      },
    });
    renderRoute('/documents/missing');

    expect(await screen.findByRole('heading', { name: 'CV not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to your CVs' })).toHaveAttribute(
      'href',
      '/documents',
    );
  });

  it('can try again when the CV failed to load for another reason', async () => {
    let failing = true;
    logIn({
      [`GET /documents/${document.id}`]: () =>
        failing ? { status: 500 } : { status: 200, body: document },
    });
    renderRoute(`/documents/${document.id}`);

    const alert = await screen.findByRole('alert', {}, { timeout: 3000 });
    expect(alert).toHaveTextContent("Couldn't open this CV");
    failing = false;
    await userEvent.click(within(alert).getByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Backend CV' }),
    ).toBeInTheDocument();
  });
});
