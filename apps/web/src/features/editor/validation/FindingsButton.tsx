import { CircleAlert, CircleCheck } from 'lucide-react';

import { cx } from '../../../shared/ui/index.ts';
import { countFindings, describeCounts, type FindingCounts } from './finding-counts.ts';
import { useFindings } from './findings-context.ts';

/** The top bar's finding count; opens the findings panel. */
export function FindingsButton({ onClick }: { onClick: () => void }) {
  const counts = countFindings(useFindings());
  const Icon = counts.error + counts.warning === 0 ? CircleCheck : CircleAlert;

  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'flex items-center gap-1.5 rounded-control px-2 py-1 text-sm transition-colors hover:bg-ink/5',
        toneOf(counts),
      )}
    >
      <Icon size={16} strokeWidth={1.5} aria-hidden />
      {describeCounts(counts)}
    </button>
  );
}

/** Red with errors, terracotta with only warnings, green when clean. */
function toneOf({ error, warning }: FindingCounts): string {
  if (error > 0) {
    return 'text-danger';
  }
  return warning > 0 ? 'text-mark-ink' : 'text-success';
}
