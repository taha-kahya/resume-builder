import type { AccessTokenResponse } from '@resume-builder/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useSyncExternalStore } from 'react';

import { tokenStore } from '../../shared/api/index.ts';
import { authApi } from './auth-api.ts';

const isLoggedIn = () => tokenStore.get() !== null;

/**
 * Whether there is a session. Follows the token store, so it turns false as soon
 * as the token is cleared, by logging out or by the API rejecting an expired token.
 */
export function useIsLoggedIn(): boolean {
  return useSyncExternalStore(tokenStore.subscribe, isLoggedIn);
}

export const currentUserQueryKey = ['auth', 'me'] as const;

/** The logged-in user's account. */
export function useCurrentUser() {
  return useQuery({ queryKey: currentUserQueryKey, queryFn: authApi.currentUser });
}

/**
 * Stores a new session. The route guards react to it: the login page sends the
 * user on to where they were going.
 */
export function startSession({ accessToken }: AccessTokenResponse): void {
  tokenStore.set(accessToken);
}

/** Ends the session and drops all cached data of the user. */
export function useLogout(): () => void {
  const queryClient = useQueryClient();
  return useCallback(() => {
    tokenStore.clear();
    queryClient.clear();
  }, [queryClient]);
}
