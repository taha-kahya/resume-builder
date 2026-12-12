import { sectionIdSchema, SetApplicationContextCommand } from '@resume-builder/core';
import { aDocumentContent, deepFreeze } from '@resume-builder/core/testing';
import { describe, expect, it } from 'vitest';

import { editorReducer, initEditor, type EditorState } from './editor-reducer.ts';

const document = deepFreeze(aDocumentContent());
const setCompany = (state: EditorState, company: string, at: number) =>
  editorReducer(state, {
    type: 'execute',
    command: SetApplicationContextCommand.create(state.document, { changes: { company }, at }),
  });

describe('editorReducer', () => {
  const start = initEditor({ document, version: 1 });

  it('executes a command and can undo and redo it', () => {
    const edited = setCompany(start, 'Spotify', 0);
    expect(edited.document.application.company).toBe('Spotify');
    expect(edited.history.canUndo).toBe(true);

    const undone = editorReducer(edited, { type: 'undo' });
    expect(undone.document).toEqual(document);

    const redone = editorReducer(undone, { type: 'redo' });
    expect(redone.document).toEqual(edited.document);
  });

  it('does nothing on undo with an empty history', () => {
    expect(editorReducer(start, { type: 'undo' })).toEqual(start);
  });

  it('keeps the history when a save completes, and records the new version', () => {
    const edited = setCompany(start, 'Spotify', 0);

    const saved = editorReducer(edited, { type: 'saved', version: 2 });

    expect(saved.version).toBe(2);
    expect(saved.history.canUndo).toBe(true);
  });

  it('starts over when other content is loaded', () => {
    const edited = setCompany(start, 'Spotify', 0);
    const other = aDocumentContent({
      sections: [
        { id: sectionIdSchema.parse('s'), kind: 'summary', title: 'Hi', visible: true, text: '' },
      ],
    });

    const loaded = editorReducer(edited, { type: 'loaded', document: other, version: 5 });

    expect(loaded).toMatchObject({ document: other, version: 5 });
    expect(loaded.history.canUndo).toBe(false);
  });
});
