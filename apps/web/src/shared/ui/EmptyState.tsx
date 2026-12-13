import type { ReactNode } from 'react';

export interface EmptyStateProps {
  title: string;
  description: string;
  /** At most one action, e.g. a primary button. */
  action?: ReactNode;
  /** 1 when the empty state is all the page shows, so it is the page's heading. */
  level?: 1 | 2 | undefined;
}

/** Shown where a list or page has nothing yet: serif headline, one sentence, one action. */
export function EmptyState({ title, description, action, level = 2 }: EmptyStateProps) {
  const Heading = level === 1 ? 'h1' : 'h2';
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <Heading className="font-serif text-3xl">{title}</Heading>
      <p className="max-w-sm text-ink-muted">{description}</p>
      {action}
    </div>
  );
}
