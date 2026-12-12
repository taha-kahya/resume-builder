import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from './api-error.ts';
import { HttpClient } from './http-client.ts';
import { createTokenStore, type TokenStore } from './token-store.ts';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

describe('HttpClient', () => {
  let tokens: TokenStore;
  let client: HttpClient;
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    localStorage.clear();
    tokens = createTokenStore();
    client = new HttpClient({ baseUrl: '/api', tokens });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    fetchMock.mockReset();
    vi.unstubAllGlobals();
  });

  const lastRequest = () => {
    const [url, init] = fetchMock.mock.lastCall ?? [];
    return { url, init, headers: new Headers(init?.headers) };
  };

  it('sends JSON with the access token and returns the parsed body', async () => {
    tokens.set('token-123');
    fetchMock.mockResolvedValue(json(200, { id: 'e1' }));

    const result = await client.post<{ id: string }>('/profile/entries', { kind: 'PROJECT' });

    const { url, init, headers } = lastRequest();
    expect(result).toEqual({ id: 'e1' });
    expect(url).toBe('/api/profile/entries');
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe('{"kind":"PROJECT"}');
    expect(headers.get('Authorization')).toBe('Bearer token-123');
    expect(headers.get('Content-Type')).toBe('application/json');
  });

  it('sends no Authorization header when logged out', async () => {
    fetchMock.mockResolvedValue(json(200, {}));

    await client.get('/health');

    expect(lastRequest().headers.has('Authorization')).toBe(false);
  });

  it('returns nothing for 204 No Content', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await expect(client.delete('/profile/entries/e1')).resolves.toBeUndefined();
  });

  it('turns an error response into an ApiError with its code and issues', async () => {
    const issues = [{ path: 'email', message: 'must be a valid email address' }];
    fetchMock.mockResolvedValue(
      json(400, { statusCode: 400, error: 'Validation', message: 'Invalid.', issues }),
    );

    const error = await client.post('/auth/register', {}).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: 'Validation', message: 'Invalid.' });
    expect((error as ApiError).issueFor('email')).toBe('must be a valid email address');
  });

  it('forgets the token on 401 and notifies subscribers', async () => {
    tokens.set('expired');
    const listener = vi.fn();
    tokens.subscribe(listener);
    fetchMock.mockResolvedValue(json(401, { error: 'Unauthenticated', message: 'Log in.' }));

    await expect(client.get('/profile')).rejects.toMatchObject({ code: 'Unauthenticated' });

    expect(tokens.get()).toBeNull();
    expect(listener).toHaveBeenCalled();
  });

  it('reports an unreachable server as a network error', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(client.get('/profile')).rejects.toMatchObject({ status: 0, code: 'Network' });
  });
});
