import { z } from 'zod';

/** A month, written YYYY-MM. CVs rarely need days. */
export const yearMonthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'must be a YYYY-MM date')
  .brand<'YearMonth'>();
export type YearMonth = z.infer<typeof yearMonthSchema>;

/** End value of something still ongoing. */
export const PRESENT = 'present';

/**
 * A period such as a job or a degree. Either end may still be empty while the
 * user is editing; missing or inconsistent dates are reported by validation,
 * not rejected by the schema.
 */
export const dateRangeSchema = z.object({
  start: yearMonthSchema.nullable(),
  end: z.union([yearMonthSchema, z.literal(PRESENT)]).nullable(),
});
export type DateRange = z.infer<typeof dateRangeSchema>;

/** Negative if a is earlier than b, positive if later, 0 if the same month. */
export function compareYearMonth(a: YearMonth, b: YearMonth): number {
  // YYYY-MM strings sort chronologically.
  return a.localeCompare(b);
}

/** The month a moment falls in, in UTC, so the server and tests agree. */
export function yearMonthOf(date: Date): YearMonth {
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return yearMonthSchema.parse(`${String(date.getUTCFullYear())}-${month}`);
}

/** False only when both ends are set and the end comes before the start. */
export function isDateRangeOrdered({ start, end }: DateRange): boolean {
  if (start === null || end === null || end === PRESENT) {
    return true;
  }
  return compareYearMonth(start, end) <= 0;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2024-09" → "Sep 2024". */
export function formatYearMonth(value: YearMonth): string {
  const [year, month] = value.split('-');
  return `${MONTHS[Number(month) - 1] ?? ''} ${year ?? ''}`;
}

/** "Sep 2020 – Jun 2024", "Sep 2020 – Present", "Sep 2020", or "" when no dates are set. */
export function formatDateRange({ start, end }: DateRange): string {
  const from = start === null ? '' : formatYearMonth(start);
  const to = end === null ? '' : end === PRESENT ? 'Present' : formatYearMonth(end);
  return [from, to].filter(Boolean).join(' – ');
}
