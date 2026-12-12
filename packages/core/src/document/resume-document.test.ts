import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';

import { aDocumentContent } from '../testing/index.ts';
import { ResumeDocument } from './resume-document.ts';

const record = { id: 'doc-1', title: 'Backend CV', content: aDocumentContent() };

describe('ResumeDocument', () => {
  it('round-trips through a record', () => {
    expect(ResumeDocument.fromRecord(record).toRecord()).toEqual(record);
  });

  it('rejects a record with invalid content', () => {
    const invalid = { ...record, content: { ...record.content, schemaVersion: 99 } };

    expect(() => ResumeDocument.fromRecord(invalid)).toThrow(ZodError);
  });

  it('returns a new document on change, leaving the original as it was', () => {
    const original = ResumeDocument.fromRecord(record);
    const changed = original.withContent(aDocumentContent({ sections: [] }));

    expect(changed.content.sections).toEqual([]);
    expect(original.content).toEqual(record.content);
  });

  it('trims titles and rejects empty ones', () => {
    const document = ResumeDocument.fromRecord(record);

    expect(document.rename('  Data CV  ').title).toBe('Data CV');
    expect(() => document.rename('   ')).toThrow(ZodError);
  });
});
