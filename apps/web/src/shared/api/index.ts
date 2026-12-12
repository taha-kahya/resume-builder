import { HttpClient } from './http-client.ts';
import { createTokenStore } from './token-store.ts';

export { ApiError, type ApiIssue } from './api-error.ts';
export { HttpClient } from './http-client.ts';
export type { TokenStore } from './token-store.ts';

/** The app's access token, shared by the HTTP client and the auth feature. */
export const tokenStore = createTokenStore();

/** The app's API client. */
export const api = new HttpClient({
  baseUrl: import.meta.env.VITE_API_URL ?? '/api',
  tokens: tokenStore,
});
