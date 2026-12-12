import { describe, expect, it } from 'vitest';

import {
  compareYearMonth,
  dateRangeSchema,
  formatDateRange,
  isDateRangeOrdered,
  PRESENT,
  yearMonthOf,
  yearMonthSchema,
  type DateRange,
} from './dates.ts';

const month = (value: string) => yearMonthSchema.parse(value);

describe('yearMonthSchema', () => {
  it.each(['2024-01', '2024-12', '1999-09'])('accepts %s', (value) => {
    expect(yearMonthSchema.safeParse(value).success).toBe(true);
  });

  it.each(['2024-1', '2024-00', '2024-13', '2024-01-15', '24-01', ''])('rejects %j', (value) => {
    expect(yearMonthSchema.safeParse(value).success).toBe(false);
  });
});

describe('dateRangeSchema', () => {
  it('accepts open ends while editing and "present" as an end', () => {
    expect(dateRangeSchema.safeParse({ start: null, end: null }).success).toBe(true);
    expect(dateRangeSchema.safeParse({ start: '2024-01', end: PRESENT }).success).toBe(true);
  });

  it('rejects "present" as a start', () => {
    expect(dateRangeSchema.safeParse({ start: PRESENT, end: null }).success).toBe(false);
  });
});

describe('compareYearMonth', () => {
  it('orders months chronologically, across years', () => {
    expect(compareYearMonth(month('2023-12'), month('2024-01'))).toBeLessThan(0);
    expect(compareYearMonth(month('2024-02'), month('2024-01'))).toBeGreaterThan(0);
    expect(compareYearMonth(month('2024-01'), month('2024-01'))).toBe(0);
  });
});

describe('isDateRangeOrdered', () => {
  const range = (start: string | null, end: string | null): DateRange =>
    dateRangeSchema.parse({ start, end });

  it('is true when the end is on or after the start', () => {
    expect(isDateRangeOrdered(range('2020-09', '2024-06'))).toBe(true);
    expect(isDateRangeOrdered(range('2024-06', '2024-06'))).toBe(true);
  });

  it('is false when the end comes before the start', () => {
    expect(isDateRangeOrdered(range('2024-06', '2020-09'))).toBe(false);
  });

  it('is true for ongoing or incomplete ranges', () => {
    expect(isDateRangeOrdered(range('2024-06', PRESENT))).toBe(true);
    expect(isDateRangeOrdered(range(null, '2020-01'))).toBe(true);
    expect(isDateRangeOrdered(range('2020-01', null))).toBe(true);
  });
});

describe('formatDateRange', () => {
  const range = (start: string | null, end: string | null): DateRange =>
    dateRangeSchema.parse({ start, end });

  it.each([
    [range('2020-09', '2024-06'), 'Sep 2020 – Jun 2024'],
    [range('2023-01', PRESENT), 'Jan 2023 – Present'],
    [range('2023-12', null), 'Dec 2023'],
    [range(null, null), ''],
  ])('formats %j as %j', (value, expected) => {
    expect(formatDateRange(value)).toBe(expected);
  });
});

describe('yearMonthOf', () => {
  it('gives the UTC month of a moment, padded', () => {
    expect(yearMonthOf(new Date('2026-03-31T23:30:00Z'))).toBe('2026-03');
    expect(yearMonthOf(new Date('2026-11-01T00:00:00Z'))).toBe('2026-11');
  });
});
