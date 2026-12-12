import { describe, expect, it } from 'vitest';

import { MAX_SHORT_TEXT } from '../model/text.ts';
import { PRESENT, yearMonthSchema } from '../model/dates.ts';
import {
  aDocumentContent,
  aDocumentEntry,
  aDocumentPersonal,
  anEntrySection,
  anExperience,
  aPersonalInfo,
  aSummarySection,
} from '../testing/index.ts';
import { validateDocument } from './validation-chain.ts';

const now = new Date('2026-06-15');
const month = (value: string) => yearMonthSchema.parse(value);

describe('validateDocument', () => {
  it('finds nothing in a complete document', () => {
    expect(validateDocument(aDocumentContent(), now)).toEqual([]);
  });

  it('runs the content checks on a well-formed document', () => {
    const content = aDocumentContent({
      personal: aDocumentPersonal({ data: aPersonalInfo({ fullName: '' }) }),
    });

    expect(validateDocument(content, now).map((finding) => finding.code)).toEqual([
      'missing-field',
    ]);
  });

  it('combines the findings of every content check, in chain order', () => {
    const content = aDocumentContent({
      application: { company: '', role: '', notes: '' },
      personal: aDocumentPersonal({ data: aPersonalInfo({ email: '' }) }),
      sections: [
        aSummarySection({ text: 'Keen on {{company}}.' }),
        anEntrySection('experience', {
          entries: [
            aDocumentEntry('experience', {
              data: anExperience({ period: { start: month('2027-01'), end: PRESENT } }),
            }),
          ],
        }),
        anEntrySection('projects', { entries: [] }),
      ],
    });

    expect(validateDocument(content, now).map((finding) => finding.code)).toEqual([
      'missing-field',
      'unresolved-placeholder',
      'future-date',
      'empty-section',
    ]);
  });

  it('reports only schema problems when the document is malformed', () => {
    const content = aDocumentContent({
      personal: aDocumentPersonal({
        data: aPersonalInfo({ fullName: '', headline: 'x'.repeat(MAX_SHORT_TEXT + 1) }),
      }),
    });

    expect(validateDocument(content, now).map((finding) => finding.code)).toEqual([
      'invalid-document',
    ]);
  });
});
