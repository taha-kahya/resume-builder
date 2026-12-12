import type { SaveDocument } from '@resume-builder/core';
import { aDocumentContent, aDocumentPersonal, aPersonalInfo } from '@resume-builder/core/testing';
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { aDocumentDetails } from '../../../test/documents.ts';
import type { MockResponse } from '../../../test/mock-api.ts';
import { renderRoute } from '../../../test/render-route.tsx';
import { logIn } from '../../../test/session.ts';
import { AUTOSAVE_DELAY_MS, AUTOSAVE_RETRY_MS } from './use-autosave.ts';

const stored = aDocumentDetails({
  content: aDocumentContent({
    personal: aDocumentPersonal({ data: aPersonalInfo({ fullName: 'Ada' }) }),
  }),
});

/** The API side of saving: records every PUT and answers with `respond`. */
function serveDocument(respond: (save: SaveDocument) => MockResponse) {
  const saves: SaveDocument[] = [];
  logIn({
    'GET /documents/doc-1': { status: 200, body: stored },
    'PUT /documents/doc-1': (body) => {
      const save = body as SaveDocument;
      saves.push(save);
      return respond(save);
    },
  });
  return saves;
}

const accept = (save: SaveDocument): MockResponse => ({
  status: 200,
  body: aDocumentDetails({ title: save.title, content: save.content, version: save.version + 1 }),
});

const saveStatus = () => screen.getByRole('status', { name: 'Save status' });
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe('autosave', () => {
  const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function openAndType(text: string) {
    renderRoute('/documents/doc-1');
    const name = await screen.findByLabelText('Full name');
    await user.type(name, text);
    return name;
  }

  it('saves once, 2 seconds after the last change, with the version it last saw', async () => {
    const saves = serveDocument(accept);
    await openAndType(' Lovelace');

    expect(saveStatus()).toHaveTextContent('Unsaved changes');
    expect(saves).toHaveLength(0);

    await wait(AUTOSAVE_DELAY_MS);

    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(saves).toHaveLength(1);
    expect(saves[0]).toMatchObject({ version: 1, title: stored.title });
    expect(saves[0]?.content.personal.data.fullName).toBe('Ada Lovelace');
  });

  it('sends the new version with the next save', async () => {
    const saves = serveDocument(accept);
    const name = await openAndType('!');
    await wait(AUTOSAVE_DELAY_MS);
    await screen.findByText('Saved');

    await user.type(name, '?');
    await wait(AUTOSAVE_DELAY_MS);

    await vi.waitFor(() => {
      expect(saves.map((save) => save.version)).toEqual([1, 2]);
    });
  });

  it('saves nothing when an undo brings back the saved content', async () => {
    const saves = serveDocument(accept);
    await openAndType('!');

    await user.keyboard('{Control>}z{/Control}');
    await wait(AUTOSAVE_DELAY_MS);

    expect(saves).toHaveLength(0);
    expect(saveStatus()).toHaveTextContent('Saved');
  });

  it('stops for good on a conflict and explains it, overwriting nothing', async () => {
    const saves = serveDocument(() => ({
      status: 409,
      body: { error: 'StaleWrite', message: 'The document was modified elsewhere.' },
    }));
    const name = await openAndType('!');
    await wait(AUTOSAVE_DELAY_MS);

    expect(await screen.findByRole('alert')).toHaveTextContent('changed in another tab');
    await user.type(name, '?');
    await wait(AUTOSAVE_RETRY_MS);

    expect(saves).toHaveLength(1);
  });

  it('offers a retry after a failed save, and retries by itself', async () => {
    let online = false;
    const saves = serveDocument((save) =>
      online ? accept(save) : { status: 503, body: { error: 'Unavailable', message: 'Down.' } },
    );
    await openAndType('!');
    await wait(AUTOSAVE_DELAY_MS);
    expect(await screen.findByText('Not saved')).toBeInTheDocument();

    online = true;
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(saves).toHaveLength(2);
  });
});
