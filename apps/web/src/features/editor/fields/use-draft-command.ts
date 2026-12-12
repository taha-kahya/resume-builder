import { InvalidEditError, type Command } from '@resume-builder/core';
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
 * Binds an input to a stored value that changes through commands. A valid change
 * runs as the command `createCommand` builds (so it can be undone); an invalid one,
 * such as a half-typed email, stays a local draft with its error, so the document
 * is always valid.
 */
export function useDraftCommand(
  stored: unknown,
  createCommand: (value: unknown) => Command,
): CommandField {
  const { execute } = useEditor();
  const [draft, setDraft] = useState<Draft | null>(null);
  const current = draft?.base === stored ? draft : null;

  return {
    value: current ? current.value : stored,
    error: current?.error,
    onChange: (value) => {
      try {
        execute(createCommand(value));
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
