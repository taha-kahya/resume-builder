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

/** False only when both ends are set and the end comes before the start. */
export function isDateRangeOrdered({ start, end }: DateRange): boolean {
  if (start === null || end === null || end === PRESENT) {
    return true;
  }
  return compareYearMonth(start, end) <= 0;
}
