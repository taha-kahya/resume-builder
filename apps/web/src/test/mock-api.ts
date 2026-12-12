import { vi } from 'vitest';

export interface MockResponse {
  status: number;
  body?: unknown;
}

/** Route → response, e.g. { 'GET /auth/me': { status: 200, body: user } }. */
export type MockRoutes = Record<string, MockResponse | ((body: unknown) => MockResponse)>;

/**
 * Replaces fetch with a fake API. Unknown routes answer 404, so a test fails
 * visibly if a component calls an endpoint the test didn't expect.
 */
export function mockApi(routes: MockRoutes) {
  const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : input.toString();
    const path = new URL(url, 'http://localhost').pathname.replace(/^\/api/, '');
    const route = routes[`${init?.method ?? 'GET'} ${path}`];
    const body: unknown = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    const { status, body: responseBody } =
      typeof route === 'function'
        ? route(body)
        : (route ?? { status: 404, body: { error: 'NotFound', message: `No mock for ${path}` } });
    await Promise.resolve();
    return new Response(responseBody === undefined ? null : JSON.stringify(responseBody), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
