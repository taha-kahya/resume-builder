import type { DocumentDetails } from '@resume-builder/core';
import { useMemo, useReducer, type ReactNode } from 'react';

import { EditorContext, type EditorContextValue } from './editor-context.ts';
import { editorReducer, initEditor } from './editor-reducer.ts';

export interface EditorProviderProps {
  /** The document as loaded; later changes come from commands, not from this prop. */
  initial: DocumentDetails;
  children: ReactNode;
}

/** Holds the editor state for one document. Remount (key by id) to edit another. */
export function EditorProvider({ initial, children }: EditorProviderProps) {
  const [state, dispatch] = useReducer(
    editorReducer,
    { document: initial.content, version: initial.version },
    initEditor,
  );

  const value = useMemo<EditorContextValue>(
    () => ({
      documentId: initial.id,
      title: initial.title,
      document: state.document,
      version: state.version,
      canUndo: state.history.canUndo,
      canRedo: state.history.canRedo,
      undoLabel: state.history.undoLabel,
      redoLabel: state.history.redoLabel,
      execute: (command) => {
        dispatch({ type: 'execute', command });
      },
      undo: () => {
        dispatch({ type: 'undo' });
      },
      redo: () => {
        dispatch({ type: 'redo' });
      },
      markSaved: (version) => {
        dispatch({ type: 'saved', version });
      },
    }),
    [initial.id, initial.title, state],
  );

  return <EditorContext value={value}>{children}</EditorContext>;
}
