import {
  ApplyProfileUpdatesCommand,
  detectProfileUpdates,
  type FieldPath,
  type PendingUpdate,
  type ProfileUpdates,
} from '@resume-builder/core';
import { useMemo } from 'react';

import { useProfile } from '../../profile/index.ts';
import { useSaveAutomaticRevision } from '../history/use-automatic-revision.ts';
import { useEditor } from '../state/editor-context.ts';

/**
 * What changed in the profile since parts of this CV were copied from it; null
 * until the profile has loaded. Profile edits in this tab update the cached
 * profile, and coming back to the tab refetches it, so edits made elsewhere show up too.
 */
export function useProfileUpdates(): ProfileUpdates | null {
  const { document } = useEditor();
  const { data: profile } = useProfile({ refetchOnWindowFocus: true });
  return useMemo(
    () => (profile ? detectProfileUpdates(document, profile) : null),
    [document, profile],
  );
}

/**
 * Applies the reviewed updates as one undoable command. When any field changes,
 * the current content is saved as an automatic revision first; if that fails,
 * the promise rejects and nothing is applied.
 */
export function useApplyProfileUpdates() {
  const editor = useEditor();
  const saveAutomaticRevision = useSaveAutomaticRevision();
  return async (updates: readonly PendingUpdate[], selected: readonly FieldPath[]) => {
    if (selected.length > 0) {
      await saveAutomaticRevision('Before applying profile updates');
    }
    editor.execute(ApplyProfileUpdatesCommand.create(editor.document, { updates, selected }));
  };
}
