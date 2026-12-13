import { LoaderCircle } from 'lucide-react';

import { cx } from './cx.ts';

export interface LoadingStateProps {
  /** What is loading, e.g. "Loading your CVs…". */
  label: string;
  className?: string;
}

/** A quiet spinner with what is loading, announced politely to screen readers. */
export function LoadingState({ label, className }: LoadingStateProps) {
  return (
    <div
      role="status"
      className={cx('flex items-center justify-center gap-2 py-16 text-ink-muted', className)}
    >
      <LoaderCircle size={16} strokeWidth={1.5} aria-hidden className="animate-spin" />
      {label}
    </div>
  );
}
