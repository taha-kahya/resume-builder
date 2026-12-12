import { tokenStore } from '../shared/api/index.ts';
import { mockApi, type MockRoutes } from './mock-api.ts';

export const TEST_USER = { id: 'user-1', email: 'ada@example.com' };

/** Starts the test logged in, with the API answering /auth/me, an empty CV list and the given routes. */
export function logIn(routes: MockRoutes = {}) {
  tokenStore.set('test-token');
  return mockApi({
    'GET /auth/me': { status: 200, body: TEST_USER },
    'GET /documents': { status: 200, body: [] },
    ...routes,
  });
}
