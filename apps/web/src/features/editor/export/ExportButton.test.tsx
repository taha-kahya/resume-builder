import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { RenderTree } from '@resume-builder/core';
import {
  aDocumentContent,
  aDocumentPersonal,
  aPersonalInfo,
  textsOf,
} from '@resume-builder/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { aDocumentDetails } from '../../../test/documents.ts';
import { fakeRenderingServices } from '../../../test/rendering.ts';
import { renderRoute } from '../../../test/render-route.tsx';
import { logIn } from '../../../test/session.ts';

const document = aDocumentDetails({
  title: 'Backend CV: Spotify',
  content: aDocumentContent({
    personal: aDocumentPersonal({ data: aPersonalInfo({ fullName: 'Ada Lovelace' }) }),
  }),
});

let downloads: { href: string; fileName: string }[];
const createObjectURL = vi.fn((_file: Blob) => 'blob:cv');

beforeEach(() => {
  downloads = [];
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloads.push({ href: this.href, fileName: this.download });
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function openEditor(details = document) {
  const rendering = fakeRenderingServices();
  logIn({ 'GET /documents/doc-1': { status: 200, body: details } });
  renderRoute('/documents/doc-1', rendering.services);
  await screen.findByLabelText('Full name');
  return rendering;
}

describe('PDF export', () => {
  it('downloads the CV as a PDF named after its title', async () => {
    await openEditor();

    await userEvent.click(screen.getByRole('button', { name: 'Export PDF' }));

    expect(downloads).toEqual([{ href: 'blob:cv', fileName: 'Backend CV Spotify.pdf' }]);
  });

  it('exports the latest edit, without waiting for the preview', async () => {
    const { toPdf } = await openEditor();
    const name = screen.getByLabelText('Full name');
    await userEvent.clear(name);
    await userEvent.type(name, 'Grace Hopper');

    await userEvent.click(screen.getByRole('button', { name: 'Export PDF' }));

    const exported = createObjectURL.mock.lastCall?.[0];
    const tree = JSON.parse((await exported?.text()) ?? '') as RenderTree;
    expect(tree.body.flatMap(textsOf)).toContain('Grace Hopper');
    expect(toPdf).toHaveBeenCalled();
  });

  it('says so when the export fails, and can be tried again', async () => {
    const { toPdf } = await openEditor();
    toPdf.mockRejectedValueOnce(new Error('render failed'));

    await userEvent.click(screen.getByRole('button', { name: 'Export PDF' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Export failed');
    expect(downloads).toEqual([]);

    await userEvent.click(screen.getByRole('button', { name: 'Export PDF' }));
    expect(downloads).toHaveLength(1);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  describe('with validation errors', () => {
    const withoutEmail = aDocumentDetails({
      title: 'Backend CV',
      content: aDocumentContent({
        personal: aDocumentPersonal({ data: aPersonalInfo({ fullName: 'Ada', email: '' }) }),
      }),
    });

    it('asks first, and exports anyway when told to', async () => {
      await openEditor(withoutEmail);

      await userEvent.click(screen.getByRole('button', { name: 'Export PDF' }));

      const question = screen.getByRole('group', { name: 'Export with errors?' });
      expect(question).toHaveTextContent('This CV has 1 error.');
      expect(downloads).toEqual([]);

      await userEvent.click(within(question).getByRole('button', { name: 'Export anyway' }));

      expect(downloads).toHaveLength(1);
      expect(question).not.toBeInTheDocument();
    });

    it('opens the findings instead, to review them', async () => {
      await openEditor(withoutEmail);

      await userEvent.click(screen.getByRole('button', { name: 'Export PDF' }));
      await userEvent.click(screen.getByRole('button', { name: 'Review' }));

      expect(screen.getByRole('heading', { name: 'Checks' })).toBeInTheDocument();
      expect(screen.queryByRole('group', { name: 'Export with errors?' })).not.toBeInTheDocument();
      expect(downloads).toEqual([]);
    });
  });
});
