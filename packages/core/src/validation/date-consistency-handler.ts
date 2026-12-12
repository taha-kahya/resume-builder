import {
  compareYearMonth,
  formatYearMonth,
  isDateRangeOrdered,
  yearMonthOf,
  type DateRange,
} from '../model/dates.ts';
import type { Finding } from './finding.ts';
import {
  describeEntry,
  entryFieldPath,
  printedEntries,
  type PrintedEntry,
} from './printed-content.ts';
import { ValidationHandler, type ValidationContext } from './validation-handler.ts';

/**
 * Checks the periods of printed entries: an end before the start is an error;
 * a start after the current month is a warning (it may be a planned job, but
 * is often a typo). A future end is fine, such as an expected graduation.
 */
export class DateConsistencyHandler extends ValidationHandler {
  protected check({ content, now }: ValidationContext): readonly Finding[] {
    return printedEntries(content).flatMap((printed) => {
      const { data } = printed.entry;
      return 'period' in data ? periodFindings(printed, data.period, now) : [];
    });
  }
}

function periodFindings(printed: PrintedEntry, period: DateRange, now: Date): Finding[] {
  const findings: Finding[] = [];
  const path = entryFieldPath(printed, 'period');
  const where = describeEntry(printed);
  if (!isDateRangeOrdered(period)) {
    findings.push({
      code: 'date-order',
      severity: 'error',
      message: `${where}: the end date is before the start date.`,
      path,
    });
  }
  if (period.start !== null && compareYearMonth(period.start, yearMonthOf(now)) > 0) {
    findings.push({
      code: 'future-date',
      severity: 'warning',
      message: `${where}: the start date, ${formatYearMonth(period.start)}, is in the future.`,
      path,
    });
  }
  return findings;
}
