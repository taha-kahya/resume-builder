import type { DocumentContent } from '@resume-builder/core';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useBlocker } from 'react-router';

import { ApiError } from '../../../shared/api/index.ts';
import { CircuitBreaker } from '../../../shared/lib/circuit-breaker.ts';
import { documentsQueryKey } from '../../documents/index.ts';
import { documentQueryKey, editorApi } from '../editor-api.ts';
import { useEditor } from '../state/editor-context.ts';

/** How long after the last change a save starts. */
export const AUTOSAVE_DELAY_MS = 2000;
/** How long to wait before trying again after a failed save (e.g. offline). */
export const AUTOSAVE_RETRY_MS = 10_000;
/** Pause after three consecutive availability failures. */
export const AUTOSAVE_COOLDOWN_MS = 30_000;

function createSaveBreaker() {
  return new CircuitBreaker({
    failureThreshold: 3,
    cooldownMs: AUTOSAVE_COOLDOWN_MS,
    isFailure: (error) =>
      error instanceof ApiError && [0, 500, 502, 503, 504].includes(error.status),
  });
}

export type SaveStatus = 'saved' | 'unsaved' | 'saving' | 'error' | 'paused' | 'conflict';

type Failure = { kind: 'error' | 'paused'; retryAt: number } | { kind: 'conflict' } | null;

export interface Autosave {
  status: SaveStatus;
  /** Saves now, e.g. from a "Retry" button. */
  saveNow: () => void;
}

/**
 * Saves the editor's document 2 seconds after the last change, sending the version
 * it last saved. A 409 means someone saved in between: autosave stops for good,
 * so nothing is overwritten. Closing the editor attempts a final save through the same breaker.
 */
export function useAutosave(): Autosave {
  const { documentId, title, document, version, markSaved } = useEditor();
  const queryClient = useQueryClient();
  const [breaker] = useState(createSaveBreaker);
  const [savedContent, setSavedContent] = useState(document);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<Failure>(null);
  const dirty = !sameContent(document, savedContent);

  const save = useCallback(async () => {
    if (failure?.kind === 'conflict') return;
    const request = breaker.tryRun(() =>
      editorApi.save(documentId, { title, content: document, version }),
    );
    if (!request) return;
    setSaving(true);
    try {
      const saved = await request;
      setSavedContent(document);
      setFailure(null);
      markSaved(saved.version);
      queryClient.setQueryData(documentQueryKey(documentId), saved);
      // Refresh the dashboard list (exactly: the open document must not be refetched).
      void queryClient.invalidateQueries({ queryKey: documentsQueryKey, exact: true });
    } catch (error) {
      setFailure(saveFailure(error, breaker));
    } finally {
      setSaving(false);
    }
  }, [breaker, failure, documentId, title, document, version, markSaved, queryClient]);

  const state = { dirty, saving, failure };
  useSaveSchedule(state, save);

  return {
    status: statusOf(state),
    saveNow: () => void save(),
  };
}

function saveFailure(error: unknown, breaker: CircuitBreaker): Failure {
  if (error instanceof ApiError && error.status === 409) return { kind: 'conflict' };
  const cooldown = breaker.retryAfterMs;
  return {
    kind: cooldown > 0 ? 'paused' : 'error',
    retryAt: Date.now() + (cooldown || AUTOSAVE_RETRY_MS),
  };
}

interface SaveState {
  dirty: boolean;
  saving: boolean;
  failure: Failure;
}

function useSaveSchedule({ dirty, saving, failure }: SaveState, save: () => Promise<void>): void {
  useEffect(() => {
    if (!dirty || saving || failure?.kind === 'conflict') {
      return;
    }
    // Editing during an outage must not restart the cooldown.
    const delay = failure ? Math.max(0, failure.retryAt - Date.now()) : AUTOSAVE_DELAY_MS;
    const timer = setTimeout(() => void save(), delay);
    return () => {
      clearTimeout(timer);
    };
  }, [dirty, saving, failure, save]);

  useBlocker(
    () =>
      dirty &&
      failure?.kind === 'paused' &&
      !window.confirm('Your changes are not saved. Leave the editor and lose them?'),
  );
  useSaveOnLeave(dirty && failure?.kind !== 'conflict', save);
}

/** Saves pending changes when the editor closes; warns before closing the tab with them. */
function useSaveOnLeave(pending: boolean, save: () => Promise<void>): void {
  const latest = useRef({ pending, save });
  useEffect(() => {
    latest.current = { pending, save };
  });

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (latest.current.pending) {
        event.preventDefault();
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      if (latest.current.pending) {
        void latest.current.save();
      }
    };
  }, []);
}

function statusOf({ dirty, saving, failure }: SaveState): SaveStatus {
  if (failure?.kind === 'conflict') return 'conflict';
  if (saving) return 'saving';
  if (!dirty) return 'saved';
  return failure?.kind ?? 'unsaved';
}

/** Content is replaced, never mutated, so equal references mean nothing changed. */
function sameContent(a: DocumentContent, b: DocumentContent): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}
