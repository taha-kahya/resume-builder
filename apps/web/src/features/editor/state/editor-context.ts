import type { Command, DocumentContent, DocumentId } from '@resume-builder/core';
import { createContext, useContext } from 'react';

export interface EditorContextValue {
  documentId: DocumentId;
  title: string;
  document: DocumentContent;
  version: number;
  canUndo: boolean;
  canRedo: boolean;
  /** "Edit position", for "Undo Edit position" tooltips. */
  undoLabel: string | undefined;
  redoLabel: string | undefined;
  execute: (command: Command) => void;
  undo: () => void;
  redo: () => void;
  /** Records a completed save. */
  markSaved: (version: number) => void;
}

export const EditorContext = createContext<EditorContextValue | null>(null);

/** The open document and the ways to change it. Components never edit content directly. */
export function useEditor(): EditorContextValue {
  const value = useContext(EditorContext);
  if (value === null) {
    throw new Error('useEditor must be used inside <EditorProvider>');
  }
  return value;
}
