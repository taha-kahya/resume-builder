import type { ReactNode } from 'react';

export interface EmptyStateProps {
  title: string;
  description: string;
  /** At most one action, e.g. a primary button. */
  action?: ReactNode;
}

/** Shown where a list or page has nothing yet: serif headline, one sentence, one action. */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <h2 className="font-serif text-3xl">{title}</h2>
      <p className="max-w-sm text-ink-muted">{description}</p>
      {action}
    </div>
  );
}
