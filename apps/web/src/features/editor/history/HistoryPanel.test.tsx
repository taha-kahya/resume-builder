import type { RenderTree, RevisionDetails, RevisionSummary } from '@resume-builder/core';
import {
  aDocumentContent,
  aDocumentPersonal,
  aPersonalInfo,
  textsOf,
} from '@resume-builder/core/testing';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, type Mock } from 'vitest';

import { aDocumentDetails } from '../../../test/documents.ts';
import type { MockRoutes } from '../../../test/mock-api.ts';
import { fakeRenderingServices } from '../../../test/rendering.ts';
import { renderRoute } from '../../../test/render-route.tsx';
import { logIn } from '../../../test/session.ts';

const withName = (fullName: string) =>
  aDocumentContent({ personal: aDocumentPersonal({ data: aPersonalInfo({ fullName }) }) });

const current = withName('Ada Lovelace');
const sentToSpotify: RevisionDetails = {
  id: '0193c5e0-0000-7000-8000-000000000001' as RevisionDetails['id'],
  kind: 'MANUAL',
  label: 'Sent to Spotify',
  createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  snapshot: withName('Ada King'),
};
const { snapshot: _snapshot, ...sentToSpotifySummary } = sentToSpotify;
const revisionsPath = '/documents/doc-1/revisions';

async function openHistory(routes: MockRoutes = {}) {
  const rendering = fakeRenderingServices();
  logIn({
    'GET /documents/doc-1': { status: 200, body: aDocumentDetails({ content: current }) },
    [`GET ${revisionsPath}`]: { status: 200, body: [sentToSpotifySummary] },
    [`GET ${revisionsPath}/${sentToSpotify.id}`]: { status: 200, body: sentToSpotify },
    ...routes,
  });
  renderRoute('/documents/doc-1', rendering.services);
  await userEvent.click(await screen.findByRole('button', { name: 'History' }));
  return { toPdf: rendering.toPdf };
}

/** The texts of the PDF the preview rendered last. */
function lastRenderedTexts(toPdf: Mock<(tree: RenderTree) => Promise<Blob>>): string[] {
  const tree = toPdf.mock.lastCall?.[0];
  if (tree === undefined) {
    throw new Error('Nothing was rendered');
  }
  return tree.body.flatMap(textsOf);
}

const panel = () => within(screen.getByRole('region', { name: 'Edit' }));
const version = async (name: string) => within(await panel().findByRole('article', { name }));

describe('history panel', () => {
  it('lists the saved versions', async () => {
    await openHistory();

    const item = await version('Sent to Spotify');

    expect(item.getByText('2 days ago')).toBeInTheDocument();
  });

  it('says so when there are none', async () => {
    await openHistory({ [`GET ${revisionsPath}`]: { status: 200, body: [] } });

    expect(await panel().findByText(/No saved versions yet/)).toBeInTheDocument();
  });

  it('saves the current content as a named version', async () => {
    const posted: unknown[] = [];
    const created: RevisionSummary = { ...sentToSpotifySummary, label: 'Sent to Figma' };
    let listed = 0;
    await openHistory({
      [`GET ${revisionsPath}`]: () => {
        listed += 1;
        return { status: 200, body: [sentToSpotifySummary] };
      },
      [`POST ${revisionsPath}`]: (body) => {
        posted.push(body);
        return { status: 201, body: created };
      },
    });

    await userEvent.type(panel().getByLabelText('Version name'), '  Sent to Figma ');
    await userEvent.click(panel().getByRole('button', { name: 'Save version' }));

    await waitFor(() => {
      expect(posted).toEqual([{ kind: 'MANUAL', label: 'Sent to Figma', snapshot: current }]);
    });
    expect(panel().getByLabelText('Version name')).toHaveValue('');
    // The list is fetched again to show the new version.
    await waitFor(() => {
      expect(listed).toBe(2);
    });
  });

  it('previews a version on the desk without changing the document', async () => {
    const { toPdf } = await openHistory();
    const item = await version('Sent to Spotify');

    await userEvent.click(item.getByRole('button', { name: 'Preview' }));

    expect(
      await screen.findByText('Showing “Sent to Spotify”, saved 2 days ago.'),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(lastRenderedTexts(toPdf)).toContain('Ada King');
    });

    await userEvent.click(screen.getByRole('button', { name: 'Back to current' }));
    await waitFor(() => {
      expect(lastRenderedTexts(toPdf)).toContain('Ada Lovelace');
    });
  });

  it('restores a version as an undoable edit', async () => {
    await openHistory({ [`POST ${revisionsPath}`]: { status: 201, body: sentToSpotifySummary } });
    const item = await version('Sent to Spotify');

    await userEvent.click(item.getByRole('button', { name: 'Restore' }));
    await userEvent.click(await screen.findByRole('button', { name: /^Undo Restore version/ }));
    await userEvent.click(screen.getByRole('button', { name: /^Redo Restore version/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Personal details' }));

    expect(screen.getByLabelText('Full name')).toHaveValue('Ada King');
  });

  it('deletes a version after confirming', async () => {
    const deleted: string[] = [];
    await openHistory({
      [`DELETE ${revisionsPath}/${sentToSpotify.id}`]: () => {
        deleted.push(sentToSpotify.id);
        return { status: 204 };
      },
    });
    const item = await version('Sent to Spotify');

    await userEvent.click(item.getByRole('button', { name: 'Delete' }));
    await userEvent.click(item.getByRole('button', { name: 'Delete' }));

    await waitFor(() => {
      expect(deleted).toEqual([sentToSpotify.id]);
    });
  });

  describe('before restoring', () => {
    it('saves the current content as an automatic revision', async () => {
      const posted: unknown[] = [];
      await openHistory({
        [`POST ${revisionsPath}`]: (body) => {
          posted.push(body);
          return { status: 201, body: { ...sentToSpotifySummary, kind: 'AUTO' } };
        },
      });

      await userEvent.click(
        (await version('Sent to Spotify')).getByRole('button', { name: 'Restore' }),
      );

      await screen.findByRole('button', { name: /^Undo Restore version/ });
      expect(posted).toEqual([
        { kind: 'AUTO', label: 'Before restoring “Sent to Spotify”', snapshot: current },
      ]);
    });

    it("doesn't restore when the automatic revision can't be saved", async () => {
      await openHistory({ [`POST ${revisionsPath}`]: { status: 500 } });
      const item = await version('Sent to Spotify');

      await userEvent.click(item.getByRole('button', { name: 'Restore' }));

      expect(await item.findByRole('alert')).toHaveTextContent('Something went wrong');
      expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    });
  });
});
