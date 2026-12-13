import { PRESENT, type DateRange } from '../model/dates.ts';

/** A period's start and end in JSON Resume form. */
export interface JsonResumePeriod {
  startDate?: string | undefined;
  endDate?: string | undefined;
}

/** A period as the profile stores it, before validation: a bad date stays as written. */
export interface PeriodCandidate {
  start: string | null;
  end: string | null;
}

/**
 * "2020-09-01" and "2020-09" become "2020-09"; a year alone becomes its January.
 * Anything else is kept as written, so validation reports it.
 */
function toYearMonth(date: string): string {
  const match = /^(\d{4})(?:-(\d{2}))?(?:-\d{2})?$/.exec(date);
  return match ? `${match[1] ?? ''}-${match[2] ?? '01'}` : date;
}

/** In JSON Resume a missing end date means "until now", once there is a start. */
export function periodFromJsonResume({ startDate, endDate }: JsonResumePeriod): PeriodCandidate {
  const start = startDate ? toYearMonth(startDate) : null;
  const end = endDate ? toYearMonth(endDate) : start === null ? null : PRESENT;
  return { start, end };
}

/** The reverse of periodFromJsonResume. An open end (present or not set yet) is left out. */
export function periodToJsonResume({ start, end }: DateRange): JsonResumePeriod {
  return {
    ...(start === null ? {} : { startDate: start }),
    ...(end === null || end === PRESENT ? {} : { endDate: end }),
  };
}
