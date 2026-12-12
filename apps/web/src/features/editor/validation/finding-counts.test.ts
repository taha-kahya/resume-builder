import type { Finding, FindingSeverity } from '@resume-builder/core';
import { describe, expect, it } from 'vitest';

import { countFindings, describeCounts } from './finding-counts.ts';

const aFinding = (severity: FindingSeverity): Finding => ({
  code: 'missing-field',
  severity,
  message: 'Problem.',
  path: null,
});

describe('countFindings', () => {
  it('counts errors and warnings', () => {
    expect(countFindings([aFinding('error'), aFinding('warning'), aFinding('error')])).toEqual({
      error: 2,
      warning: 1,
    });
  });
});

describe('describeCounts', () => {
  it.each([
    [{ error: 0, warning: 0 }, 'No problems'],
    [{ error: 1, warning: 0 }, '1 error'],
    [{ error: 0, warning: 3 }, '3 warnings'],
    [{ error: 2, warning: 1 }, '2 errors, 1 warning'],
  ])('describes %o as "%s"', (counts, text) => {
    expect(describeCounts(counts)).toBe(text);
  });
});
