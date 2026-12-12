/** Holds the access token and tells subscribers when it changes (login, logout, expiry). */
export interface TokenStore {
  get: () => string | null;
  set: (token: string) => void;
  clear: () => void;
  /** Returns an unsubscribe function; fits React's useSyncExternalStore. */
  subscribe: (listener: () => void) => () => void;
}

export const TOKEN_STORAGE_KEY = 'resume-builder.access-token';

/** Keeps the token in localStorage, so it survives reloads (ADR-0006). */
export function createTokenStore(storage: Storage = localStorage): TokenStore {
  const listeners = new Set<() => void>();
  const notify = () => {
    listeners.forEach((listener) => {
      listener();
    });
  };

  return {
    get: () => storage.getItem(TOKEN_STORAGE_KEY),
    set: (token) => {
      storage.setItem(TOKEN_STORAGE_KEY, token);
      notify();
    },
    clear: () => {
      storage.removeItem(TOKEN_STORAGE_KEY);
      notify();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
