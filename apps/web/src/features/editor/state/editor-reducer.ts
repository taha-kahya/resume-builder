import { CommandHistory, type Command, type DocumentContent } from '@resume-builder/core';

export interface EditorState {
  /** Undo and redo stacks, from core. */
  history: CommandHistory;
  /** The content being edited. */
  document: DocumentContent;
  /** The server's version of the last save; the next save must name it. */
  version: number;
}

export type EditorAction =
  | { type: 'execute'; command: Command }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'loaded'; document: DocumentContent; version: number }
  | { type: 'saved'; version: number };

/** A fresh editor for loaded content, with empty history. */
export function initEditor({
  document,
  version,
}: Pick<EditorState, 'document' | 'version'>): EditorState {
  return { history: CommandHistory.empty(), document, version };
}

/**
 * Editor state transitions. Undo logic lives in CommandHistory, so this only
 * routes actions to it and stores the result.
 */
export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'execute':
      return { ...state, ...fromHistory(state.history.execute(action.command, state.document)) };
    case 'undo':
      return { ...state, ...fromHistory(state.history.undo(state.document)) };
    case 'redo':
      return { ...state, ...fromHistory(state.history.redo(state.document)) };
    case 'loaded':
      return initEditor(action);
    case 'saved':
      return { ...state, version: action.version };
  }
}

function fromHistory({ history, content }: { history: CommandHistory; content: DocumentContent }) {
  return { history, document: content };
}
