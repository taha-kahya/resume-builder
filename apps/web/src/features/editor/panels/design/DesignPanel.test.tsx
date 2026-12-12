import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { RenderTree } from '@resume-builder/core';
import { aDocumentContent, aTheme } from '@resume-builder/core/testing';
import { describe, expect, it } from 'vitest';

import { aDocumentDetails } from '../../../../test/documents.ts';
import { fakeRenderingServices } from '../../../../test/rendering.ts';
import { renderRoute } from '../../../../test/render-route.tsx';
import { logIn } from '../../../../test/session.ts';

const document = aDocumentDetails({
  content: aDocumentContent({
    layout: { id: 'single-column' },
    theme: aTheme({
      fontFamily: 'inter',
      accentColor: '#2b4c7e',
      baseFontSize: 10.5,
      spacing: 'normal',
    }),
  }),
});

async function openDesign() {
  const rendering = fakeRenderingServices();
  logIn({ 'GET /documents/doc-1': { status: 200, body: document } });
  renderRoute('/documents/doc-1', rendering.services);
  const rail = within(await screen.findByRole('navigation', { name: 'Sections' }));
  await userEvent.click(rail.getByRole('button', { name: 'Design' }));
  const panel = within(screen.getByRole('region', { name: 'Edit' }));
  /** The tree the preview rendered last, once it satisfies `check`. */
  const rendered = async (check: (tree: RenderTree) => void) => {
    await waitFor(() => {
      const tree = rendering.toPdf.mock.lastCall?.[0];
      if (tree === undefined) {
        throw new Error('Nothing rendered yet');
      }
      check(tree);
    });
  };
  return { panel, rendered };
}

/** Two-column pages put their columns in a row right after the name. */
const isTwoColumn = (tree: RenderTree) => tree.body[1]?.type === 'row';

describe('design panel', () => {
  it('offers both templates and switches the preview to the one picked', async () => {
    const { panel, rendered } = await openDesign();
    const classic = panel.getByRole('radio', { name: /^Classic/ });
    expect(classic).toBeChecked();

    await userEvent.click(panel.getByRole('radio', { name: /Sidebar/ }));

    expect(panel.getByRole('radio', { name: /Sidebar/ })).toBeChecked();
    await rendered((tree) => {
      expect(isTwoColumn(tree)).toBe(true);
    });
  });

  it('changes font, size and spacing in the preview', async () => {
    const { panel, rendered } = await openDesign();

    await userEvent.click(panel.getByRole('radio', { name: /Source Serif/ }));
    await userEvent.selectOptions(panel.getByLabelText('Font size'), '11');
    await userEvent.click(panel.getByRole('radio', { name: /Compact/ }));

    await rendered((tree) => {
      expect(tree.theme).toMatchObject({
        fontFamily: 'source-serif',
        baseFontSize: 11,
        spacing: 'compact',
      });
    });
  });

  it('sets the accent color from a preset or the color picker', async () => {
    const { panel, rendered } = await openDesign();
    expect(panel.getByRole('radio', { name: 'Ink blue' })).toBeChecked();

    await userEvent.click(panel.getByRole('radio', { name: 'Forest' }));
    await rendered((tree) => {
      expect(tree.theme.accentColor).toBe('#3f6b4f');
    });

    fireEvent.change(panel.getByLabelText('Custom color'), { target: { value: '#123456' } });
    await rendered((tree) => {
      expect(tree.theme.accentColor).toBe('#123456');
    });
    expect(panel.getByRole('radio', { name: 'Forest' })).not.toBeChecked();
  });

  it('can undo a design change like any edit', async () => {
    const { panel } = await openDesign();
    await userEvent.click(panel.getByRole('radio', { name: /Sidebar/ }));

    await userEvent.click(screen.getByRole('button', { name: /^Undo Change layout/ }));

    expect(panel.getByRole('radio', { name: /^Classic/ })).toBeChecked();
  });
});
