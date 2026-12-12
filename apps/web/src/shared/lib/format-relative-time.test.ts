import { describe, expect, it } from 'vitest';

import { formatRelativeTime } from './format-relative-time.ts';

describe('formatRelativeTime', () => {
  const now = new Date('2026-12-12T12:00:00Z');

  it.each([
    ['2026-12-12T11:59:30Z', 'just now'],
    ['2026-12-12T11:55:00Z', '5 minutes ago'],
    ['2026-12-12T09:00:00Z', '3 hours ago'],
    ['2026-12-11T12:00:00Z', 'yesterday'],
    ['2026-11-21T12:00:00Z', '3 weeks ago'],
    ['2025-12-01T12:00:00Z', 'last year'],
  ])('formats %s as "%s"', (iso, expected) => {
    expect(formatRelativeTime(iso, now)).toBe(expected);
  });
});
