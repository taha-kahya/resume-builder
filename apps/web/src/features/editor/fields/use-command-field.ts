import {
  getField,
  InvalidEditError,
  UpdateFieldCommand,
  type FieldPath,
} from '@resume-builder/core';
import { useState } from 'react';

import { useEditor } from '../state/editor-context.ts';

interface Draft {
  /** The stored value the draft was typed over; an undo or redo replaces it. */
  base: unknown;
  value: unknown;
  error: string | undefined;
}

export interface CommandField {
  value: unknown;
  error: string | undefined;
  onChange: (value: unknown) => void;
}

/**
 * Binds an input to one document field. A valid change runs as an
 * UpdateFieldCommand (so it can be undone); an invalid one, such as a half-typed
 * email, stays a local draft with its error, so the document is always valid.
 */
export function useCommandField(path: FieldPath): CommandField {
  const { document, execute } = useEditor();
  const stored = getField(document, path);
  const [draft, setDraft] = useState<Draft | null>(null);
  const current = draft?.base === stored ? draft : null;

  return {
    value: current ? current.value : stored,
    error: current?.error,
    onChange: (value) => {
      try {
        execute(UpdateFieldCommand.create(document, { path, value }));
        setDraft(null);
      } catch (error) {
        if (!(error instanceof InvalidEditError)) {
          throw error;
        }
        setDraft({ base: stored, value, error: error.problems[0] });
      }
    },
  };
}
