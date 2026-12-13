import { RestoreRevisionCommand, type RevisionSummary } from '@resume-builder/core';

import { useEditor } from '../state/editor-context.ts';
import { revisionName } from './revision-name.ts';
import { useRevisionPreview } from './revision-preview.ts';
import { useSaveAutomaticRevision } from './use-automatic-revision.ts';
import { originatorOf, useLoadMemento } from './use-revisions.ts';

export interface RevisionActions {
  /** Shows the revision on the desk, or the current document again if it is shown. */
  togglePreview: (revision: RevisionSummary) => Promise<void>;
  /**
   * Replaces the content with the revision's, as an undoable command, after
   * saving the current content as an automatic revision.
   */
  restore: (revision: RevisionSummary) => Promise<void>;
}

export function useRevisionActions(): RevisionActions {
  const editor = useEditor();
  const { previewed, setPreviewed } = useRevisionPreview();
  const loadMemento = useLoadMemento();
  const saveAutomaticRevision = useSaveAutomaticRevision();

  return {
    togglePreview: async (revision) => {
      if (previewed?.revision.id === revision.id) {
        setPreviewed(null);
        return;
      }
      const memento = await loadMemento(revision.id);
      setPreviewed({ revision, content: originatorOf(editor).restore(memento).content });
    },
    restore: async (revision) => {
      const memento = await loadMemento(revision.id);
      await saveAutomaticRevision(`Before restoring “${revisionName(revision)}”`);
      editor.execute(RestoreRevisionCommand.create(originatorOf(editor), memento));
      setPreviewed(null);
    },
  };
}
