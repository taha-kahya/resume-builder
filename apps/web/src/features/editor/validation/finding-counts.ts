import type { Finding, FindingSeverity } from '@resume-builder/core';

export type FindingCounts = Readonly<Record<FindingSeverity, number>>;

export function countFindings(findings: readonly Finding[]): FindingCounts {
  return {
    error: findings.filter((finding) => finding.severity === 'error').length,
    warning: findings.filter((finding) => finding.severity === 'warning').length,
  };
}

/** "2 errors, 1 warning", or "No problems". */
export function describeCounts({ error, warning }: FindingCounts): string {
  const parts = [plural(error, 'error'), plural(warning, 'warning')].filter((part) => part !== '');
  return parts.length > 0 ? parts.join(', ') : 'No problems';
}

function plural(count: number, noun: string): string {
  if (count === 0) {
    return '';
  }
  return `${String(count)} ${noun}${count === 1 ? '' : 's'}`;
}
