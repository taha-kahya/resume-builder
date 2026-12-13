import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';

import { aDocumentContent, sequentialIds } from '../testing/index.ts';

const ids = sequentialIds();
import { ResumeDocument } from './resume-document.ts';

const record = { id: 'doc-1', title: 'Backend CV', content: aDocumentContent() };

describe('ResumeDocument', () => {
  it('round-trips through a record', () => {
    expect(ResumeDocument.fromRecord(record, ids).toRecord()).toEqual(record);
  });

  it('rejects a record with invalid content', () => {
    const invalid = { ...record, content: { ...record.content, schemaVersion: 99 } };

    expect(() => ResumeDocument.fromRecord(invalid, ids)).toThrow(ZodError);
  });

  it('returns a new document on change, leaving the original as it was', () => {
    const original = ResumeDocument.fromRecord(record, ids);
    const changed = original.withContent(aDocumentContent({ sections: [] }));

    expect(changed.content.sections).toEqual([]);
    expect(original.content).toEqual(record.content);
  });

  it('trims titles and rejects empty ones', () => {
    const document = ResumeDocument.fromRecord(record, ids);

    expect(document.rename('  Data CV  ').title).toBe('Data CV');
    expect(() => document.rename('   ')).toThrow(ZodError);
  });
});
