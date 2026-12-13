import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';

import { aDocumentContent, aSummarySection, sequentialIds } from '../testing/index.ts';

const ids = sequentialIds();
import { DocumentMemento } from './document-memento.ts';
import { ResumeDocument } from './resume-document.ts';

const content = aDocumentContent({ layout: { id: 'two-column' } });
const document = ResumeDocument.fromRecord({ id: 'doc-1', title: 'Backend CV', content }, ids);
const metadata = {
  kind: 'MANUAL',
  label: 'Sent to Spotify',
  createdAt: new Date('2026-06-15T12:00:00Z'),
} as const;

describe('DocumentMemento', () => {
  it('restores the document to the saved content: sections, layout and theme', () => {
    const memento = document.createMemento(metadata);
    const edited = document.withContent(aDocumentContent({ sections: [] }));

    expect(edited.restore(memento).content).toEqual(content);
  });

  it('exposes its metadata but not its state', () => {
    const memento = document.createMemento(metadata);

    expect(memento).toMatchObject(metadata);
    expect(Object.keys(memento)).not.toContain('state');
    expect(JSON.stringify(memento)).not.toContain('Summary');
  });

  it('keeps a frozen copy, so nothing can change a saved state', () => {
    const mutable = aDocumentContent();
    const memento = ResumeDocument.fromRecord(
      {
        id: 'doc-1',
        title: 'CV',
        content: mutable,
      },
      ids,
    ).createMemento(metadata);
    const original = structuredClone(mutable);

    mutable.sections.push(aSummarySection());
    const restored = document.restore(memento).content;

    expect(restored).toEqual(original);
    expect(Object.isFrozen(restored.sections)).toBe(true);
  });

  it('round-trips through its serialized record', () => {
    const memento = document.createMemento(metadata);

    const copy = DocumentMemento.deserialize(JSON.parse(JSON.stringify(memento.serialize())));

    expect(copy).toMatchObject(metadata);
    expect(document.restore(copy).content).toEqual(content);
  });

  it('rejects a record with an invalid snapshot', () => {
    const record = { ...document.createMemento(metadata).serialize(), snapshot: { sections: [] } };

    expect(() => DocumentMemento.deserialize(record)).toThrow(ZodError);
  });
});
