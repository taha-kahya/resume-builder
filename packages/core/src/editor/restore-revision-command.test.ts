import { describe, expect, it } from 'vitest';

import { ResumeDocument } from '../document/resume-document.ts';
import { aDocumentContent, aTheme, deepFreeze, sequentialIds } from '../testing/index.ts';

const ids = sequentialIds();
import { CommandHistory } from './command-history.ts';
import { RestoreRevisionCommand } from './restore-revision-command.ts';

const saved = deepFreeze(aDocumentContent({ theme: aTheme({ accentColor: '#7a2e3a' }) }));
const current = deepFreeze(aDocumentContent({ layout: { id: 'two-column' } }));
const memento = ResumeDocument.fromRecord(
  {
    id: 'doc-1',
    title: 'CV',
    content: saved,
  },
  ids,
).createMemento({ kind: 'MANUAL', label: null, createdAt: new Date('2026-06-15T12:00:00Z') });

describe('RestoreRevisionCommand', () => {
  it('replaces the content with the revision, and undo brings the edits back', () => {
    const document = ResumeDocument.fromRecord({ id: 'doc-1', title: 'CV', content: current }, ids);
    const command = RestoreRevisionCommand.create(document, memento);

    const restored = CommandHistory.empty().execute(command, current);

    expect(restored.content).toEqual(saved);
    expect(restored.history.undoLabel).toBe('Restore version');
    expect(restored.history.undo(restored.content).content).toEqual(current);
  });
});
