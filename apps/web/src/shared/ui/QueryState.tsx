import type { ReactNode } from 'react';

import { ErrorState } from './ErrorState.tsx';
import { LoadingState } from './LoadingState.tsx';

/** The parts of a query result (TanStack Query's, for one) that QueryState reads. */
export interface QueryLike<Data> {
  data: Data | undefined;
  isError: boolean;
  refetch: () => unknown;
}

export interface QueryStateProps<Data> {
  query: QueryLike<Data>;
  /** Shown while loading, e.g. "Loading your CVs…". */
  loadingLabel: string;
  /** Shown when loading failed, e.g. "Couldn't load your CVs". */
  errorTitle: string;
  children: (data: Data) => ReactNode;
}

/**
 * A query's data, or else its loading or error state, the same way on every page.
 * Data that loaded once stays on screen when a later refetch fails.
 */
export function QueryState<Data>({
  query,
  loadingLabel,
  errorTitle,
  children,
}: QueryStateProps<Data>) {
  if (query.data !== undefined) {
    return children(query.data);
  }
  if (query.isError) {
    return (
      <ErrorState
        title={errorTitle}
        onRetry={() => {
          query.refetch();
        }}
      />
    );
  }
  return <LoadingState label={loadingLabel} />;
}
