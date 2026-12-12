import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { RenderTree } from '@resume-builder/core';
import {
  aDocumentContent,
  aDocumentPersonal,
  aPersonalInfo,
  textsOf,
} from '@resume-builder/core/testing';
import { describe, expect, it } from 'vitest';

import { aDocumentDetails } from '../../../test/documents.ts';
import { fakeRenderingServices } from '../../../test/rendering.ts';
import { renderRoute } from '../../../test/render-route.tsx';
import { logIn } from '../../../test/session.ts';

const document = aDocumentDetails({
  content: aDocumentContent({
    personal: aDocumentPersonal({ data: aPersonalInfo({ fullName: 'Ada Lovelace' }) }),
    application: { company: 'Spotify', role: 'Backend Intern', notes: '' },
  }),
});

const textsOfTree = (tree: RenderTree | undefined) => tree?.body.flatMap(textsOf) ?? [];

async function openEditor(pageCount = 1) {
  const rendering = fakeRenderingServices({ pageCount });
  logIn({ 'GET /documents/doc-1': { status: 200, body: document } });
  renderRoute('/documents/doc-1', rendering.services);
  const preview = within(await screen.findByRole('region', { name: 'Preview' }));
  return { ...rendering, preview };
}

describe('preview pane', () => {
  it('shows every page of the rendered CV', async () => {
    const { preview, toPdf } = await openEditor(2);

    expect(await preview.findByRole('img', { name: 'Page 1 of 2' })).toBeInTheDocument();
    expect(preview.getByRole('img', { name: 'Page 2 of 2' })).toBeInTheDocument();
    expect(preview.getByText('2 pages')).toBeInTheDocument();
    expect(textsOfTree(toPdf.mock.lastCall?.[0])).toContain('Ada Lovelace');
  });

  it('renders again once typing pauses, not on every key', async () => {
    const { preview, toPdf } = await openEditor();
    await preview.findByRole('img', { name: 'Page 1 of 1' });
    const rendersBefore = toPdf.mock.calls.length;

    const name = screen.getByLabelText('Full name');
    await userEvent.clear(name);
    await userEvent.type(name, 'Grace Hopper');

    expect(preview.getByRole('status', { name: 'Preview status' })).toHaveTextContent('Updating…');
    await waitFor(() => {
      expect(textsOfTree(toPdf.mock.lastCall?.[0])).toContain('Grace Hopper');
    });
    expect(toPdf.mock.calls.length - rendersBefore).toBeLessThanOrEqual(2);
    await waitFor(() => {
      expect(preview.getByRole('status', { name: 'Preview status' })).toHaveTextContent('');
    });
  });

  it('fills in the application placeholders', async () => {
    const { preview, toPdf } = await openEditor();
    await preview.findByRole('img', { name: 'Page 1 of 1' });

    const headline = screen.getByLabelText('Headline');
    await userEvent.clear(headline);
    await userEvent.type(headline, '{{{{role}} at {{{{company}}');

    await waitFor(() => {
      expect(textsOfTree(toPdf.mock.lastCall?.[0])).toContain('Backend Intern at Spotify');
    });
  });

  it('zooms the pages in and out', async () => {
    const { preview, draw } = await openEditor();
    const page = await preview.findByRole('img', { name: 'Page 1 of 1' });
    expect(preview.getByLabelText('Zoom')).toHaveTextContent('75%');

    await userEvent.click(preview.getByRole('button', { name: 'Zoom in' }));

    expect(preview.getByLabelText('Zoom')).toHaveTextContent('100%');
    expect(draw).toHaveBeenLastCalledWith(page, expect.objectContaining({ index: 0, zoom: 1 }));
  });

  it('keeps the last good preview and says so when rendering fails', async () => {
    const { preview, toPdf } = await openEditor();
    await preview.findByRole('img', { name: 'Page 1 of 1' });
    toPdf.mockRejectedValueOnce(new Error('font missing'));

    await userEvent.type(screen.getByLabelText('Full name'), 'x');

    expect(await preview.findByText('Preview not updated')).toBeInTheDocument();
    expect(preview.getByRole('img', { name: 'Page 1 of 1' })).toBeInTheDocument();
  });
});
