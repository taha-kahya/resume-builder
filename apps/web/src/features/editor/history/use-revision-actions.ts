import { RestoreRevisionCommand, type RevisionSummary } from '@resume-builder/core';

import { useEditor } from '../state/editor-context.ts';
import { useRevisionPreview } from './revision-preview.ts';
import { originatorOf, useLoadMemento } from './use-revisions.ts';

export interface RevisionActions {
  /** Shows the revision on the desk, or the current document again if it is shown. */
  togglePreview: (revision: RevisionSummary) => Promise<void>;
  /** Replaces the content with the revision's, as an undoable command. */
  restore: (revision: RevisionSummary) => Promise<void>;
}

export function useRevisionActions(): RevisionActions {
  const editor = useEditor();
  const { previewed, setPreviewed } = useRevisionPreview();
  const loadMemento = useLoadMemento();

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
      editor.execute(RestoreRevisionCommand.create(originatorOf(editor), memento));
      setPreviewed(null);
    },
  };
}
