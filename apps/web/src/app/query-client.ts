import { QueryClient } from '@tanstack/react-query';

import { ApiError } from '../shared/api/index.ts';

const MAX_RETRIES = 1;

/** Only failures that may go away on their own: no connection, or a server error. */
export function isRetryable(error: unknown): boolean {
  return !(error instanceof ApiError) || error.status === 0 || error.status >= 500;
}

/** Server state cache. One per app; tests create their own. */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failures, error) => failures < MAX_RETRIES && isRetryable(error),
        refetchOnWindowFocus: false,
      },
    },
  });
}
