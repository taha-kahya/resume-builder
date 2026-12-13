import { Button } from './Button.tsx';
import { EmptyState } from './EmptyState.tsx';

export interface ErrorStateProps {
  title: string;
  description?: string;
  onRetry: () => void;
  /** 1 when the error is all the page shows. */
  level?: 1 | 2 | undefined;
}

/** Something couldn't load: what failed, and a way to try again without reloading. */
export function ErrorState({
  title,
  description = 'Check your connection and try again.',
  onRetry,
  level,
}: ErrorStateProps) {
  return (
    <div role="alert">
      <EmptyState
        title={title}
        description={description}
        level={level}
        action={<Button onClick={onRetry}>Try again</Button>}
      />
    </div>
  );
}
