import type { DocumentContent } from '@resume-builder/core';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import { ApiError } from '../../../shared/api/index.ts';
import { documentsQueryKey } from '../../documents/index.ts';
import { documentQueryKey, editorApi } from '../editor-api.ts';
import { useEditor } from '../state/editor-context.ts';

/** How long after the last change a save starts. */
export const AUTOSAVE_DELAY_MS = 2000;
/** How long to wait before trying again after a failed save (e.g. offline). */
export const AUTOSAVE_RETRY_MS = 10_000;

export type SaveStatus = 'saved' | 'unsaved' | 'saving' | 'error' | 'conflict';

type Failure = 'error' | 'conflict' | null;

export interface Autosave {
  status: SaveStatus;
  /** Saves now, e.g. from a "Retry" button. */
  saveNow: () => void;
}

/**
 * Saves the editor's document 2 seconds after the last change, sending the version
 * it last saved. A 409 means someone saved in between: autosave stops for good,
 * so nothing is overwritten. Pending changes are saved when the editor closes.
 */
export function useAutosave(): Autosave {
  const { documentId, title, document, version, markSaved } = useEditor();
  const queryClient = useQueryClient();
  const [savedContent, setSavedContent] = useState(document);
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<Failure>(null);
  const dirty = !sameContent(document, savedContent);

  const save = useCallback(async () => {
    setSaving(true);
    try {
      const saved = await editorApi.save(documentId, { title, content: document, version });
      setSavedContent(document);
      setFailure(null);
      markSaved(saved.version);
      queryClient.setQueryData(documentQueryKey(documentId), saved);
      // Refresh the dashboard list (exactly: the open document must not be refetched).
      void queryClient.invalidateQueries({ queryKey: documentsQueryKey, exact: true });
    } catch (error) {
      setFailure(error instanceof ApiError && error.status === 409 ? 'conflict' : 'error');
    } finally {
      setSaving(false);
    }
  }, [documentId, title, document, version, markSaved, queryClient]);

  useEffect(() => {
    if (!dirty || saving || failure === 'conflict') {
      return;
    }
    const timer = setTimeout(
      () => void save(),
      failure === 'error' ? AUTOSAVE_RETRY_MS : AUTOSAVE_DELAY_MS,
    );
    return () => {
      clearTimeout(timer);
    };
  }, [dirty, saving, failure, save]);

  useSaveOnLeave(dirty && failure !== 'conflict', save);

  return {
    status: statusOf({ dirty, saving, failure }),
    saveNow: () => void save(),
  };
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

function statusOf({
  dirty,
  saving,
  failure,
}: {
  dirty: boolean;
  saving: boolean;
  failure: Failure;
}): SaveStatus {
  if (failure === 'conflict') return 'conflict';
  if (saving) return 'saving';
  if (failure === 'error') return 'error';
  return dirty ? 'unsaved' : 'saved';
}

/** Content is replaced, never mutated, so equal references mean nothing changed. */
function sameContent(a: DocumentContent, b: DocumentContent): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}
