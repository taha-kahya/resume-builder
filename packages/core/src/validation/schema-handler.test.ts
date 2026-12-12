import { describe, expect, it } from 'vitest';

import { MAX_SHORT_TEXT } from '../model/text.ts';
import type { DocumentContent } from '../model/document-content.ts';
import {
  aDocumentContent,
  aDocumentEntry,
  aDocumentPersonal,
  anEntrySection,
  aPersonalInfo,
  aSummarySection,
} from '../testing/index.ts';
import type { Finding } from './finding.ts';
import { SchemaHandler } from './schema-handler.ts';
import { ValidationHandler } from './validation-handler.ts';

const now = new Date('2026-06-15');
const tooLong = 'x'.repeat(MAX_SHORT_TEXT + 1);

function check(content: DocumentContent): readonly Finding[] {
  return new SchemaHandler().handle({ content, now });
}

/** Records whether the chain reached it. */
class SpyHandler extends ValidationHandler {
  reached = false;

  protected check(): readonly Finding[] {
    this.reached = true;
    return [];
  }
}

describe('SchemaHandler', () => {
  it('finds nothing in a valid document', () => {
    expect(check(aDocumentContent())).toEqual([]);
  });

  it('reports a personal detail that breaks the schema, pointing at the field', () => {
    const content = aDocumentContent({
      personal: aDocumentPersonal({ data: aPersonalInfo({ headline: tooLong }) }),
    });

    expect(check(content)).toEqual([
      expect.objectContaining({
        code: 'invalid-document',
        severity: 'error',
        path: { scope: 'personal', field: 'headline' },
      }),
    ]);
  });

  it('points at the section field or entry field that breaks the schema', () => {
    const summary = aSummarySection({ title: tooLong });
    const entry = aDocumentEntry('experience');
    const experience = anEntrySection('experience', {
      entries: [{ ...entry, data: { ...entry.data, position: tooLong } }],
    });

    const paths = check(aDocumentContent({ sections: [summary, experience] })).map((f) => f.path);

    expect(paths).toEqual([
      { scope: 'section', sectionId: summary.id, field: 'title' },
      { scope: 'entry', sectionId: experience.id, entryId: entry.id, field: 'position' },
    ]);
  });

  it('has no field to point at for a problem outside the fields', () => {
    const summary = aSummarySection();

    const [finding] = check(aDocumentContent({ sections: [summary, { ...summary }] }));

    expect(finding).toMatchObject({ code: 'invalid-document', path: null });
    expect(finding?.message).toContain('duplicate id');
  });

  it('stops the chain when the document is invalid', () => {
    const spy = new SpyHandler();
    const handler = new SchemaHandler();
    handler.setNext(spy);

    handler.handle({
      content: aDocumentContent({ sections: [aSummarySection({ title: tooLong })] }),
      now,
    });

    expect(spy.reached).toBe(false);
  });

  it('passes a valid document on', () => {
    const spy = new SpyHandler();
    const handler = new SchemaHandler();
    handler.setNext(spy);

    handler.handle({ content: aDocumentContent(), now });

    expect(spy.reached).toBe(true);
  });
});
