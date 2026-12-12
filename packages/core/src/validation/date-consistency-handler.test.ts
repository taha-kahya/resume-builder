import { describe, expect, it } from 'vitest';

import { PRESENT, yearMonthSchema, type DateRange } from '../model/dates.ts';
import type { DocumentContent } from '../model/document-content.ts';
import {
  aDocumentContent,
  aDocumentEntry,
  anEducation,
  anEntrySection,
  anExperience,
} from '../testing/index.ts';
import { DateConsistencyHandler } from './date-consistency-handler.ts';
import type { Finding } from './finding.ts';

const now = new Date('2026-06-15T12:00:00Z');
const month = (value: string) => yearMonthSchema.parse(value);

function check(content: DocumentContent): readonly Finding[] {
  return new DateConsistencyHandler().handle({ content, now });
}

function withExperiencePeriod(period: DateRange) {
  const entry = aDocumentEntry('experience', { data: anExperience({ period }) });
  const section = anEntrySection('experience', { entries: [entry] });
  return { content: aDocumentContent({ sections: [section] }), section, entry };
}

describe('DateConsistencyHandler', () => {
  it.each<[string, DateRange]>([
    ['an ordered period', { start: month('2020-09'), end: month('2024-06') }],
    ['a period within one month', { start: month('2024-06'), end: month('2024-06') }],
    ['an ongoing period', { start: month('2024-01'), end: PRESENT }],
    ['a start in the current month', { start: month('2026-06'), end: PRESENT }],
    ['missing dates', { start: null, end: null }],
  ])('accepts %s', (_name, period) => {
    expect(check(withExperiencePeriod(period).content)).toEqual([]);
  });

  it('reports an end before the start as an error on the period', () => {
    const { content, section, entry } = withExperiencePeriod({
      start: month('2024-06'),
      end: month('2023-01'),
    });

    expect(check(content)).toEqual([
      {
        code: 'date-order',
        severity: 'error',
        message: 'Experience, entry 1: the end date is before the start date.',
        path: { scope: 'entry', sectionId: section.id, entryId: entry.id, field: 'period' },
      },
    ]);
  });

  it('warns about a start date in the future', () => {
    const { content } = withExperiencePeriod({ start: month('2026-07'), end: PRESENT });

    expect(check(content)).toEqual([
      expect.objectContaining({
        code: 'future-date',
        severity: 'warning',
        message: 'Experience, entry 1: the start date, Jul 2026, is in the future.',
      }),
    ]);
  });

  it('accepts a future end, such as an expected graduation', () => {
    const entry = aDocumentEntry('education', {
      data: anEducation({ period: { start: month('2022-09'), end: month('2027-06') } }),
    });

    expect(
      check(aDocumentContent({ sections: [anEntrySection('education', { entries: [entry] })] })),
    ).toEqual([]);
  });

  it('ignores hidden sections, which are not printed', () => {
    const entry = aDocumentEntry('experience', {
      data: anExperience({ period: { start: month('2024-06'), end: month('2023-01') } }),
    });
    const section = anEntrySection('experience', { visible: false, entries: [entry] });

    expect(check(aDocumentContent({ sections: [section] }))).toEqual([]);
  });
});
