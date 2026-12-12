import { ApiError } from './api-error.ts';
import type { TokenStore } from './token-store.ts';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface HttpClientOptions {
  baseUrl: string;
  tokens: TokenStore;
}

/**
 * JSON over HTTP to the API. Adds the access token, turns failures into ApiError,
 * and forgets the token when the API answers 401 (expired or invalid session).
 */
export class HttpClient {
  constructor(private readonly options: HttpClientOptions) {}

  get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  put<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>('PUT', path, body);
  }

  patch<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>('PATCH', path, body);
  }

  delete(path: string): Promise<void> {
    return this.request<undefined>('DELETE', path);
  }

  private async request<T>(method: Method, path: string, body?: unknown): Promise<T> {
    const response = await this.send(method, path, body);
    if (response.status === 401) {
      this.options.tokens.clear();
    }
    if (!response.ok) {
      throw await ApiError.fromResponse(response);
    }
    // 204 No Content has no body; callers of such endpoints expect void.
    return response.status === 204 ? (undefined as T) : ((await response.json()) as T);
  }

  private async send(method: Method, path: string, body: unknown): Promise<Response> {
    const headers = new Headers({ Accept: 'application/json' });
    const token = this.options.tokens.get();
    if (token !== null) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    if (body !== undefined) {
      headers.set('Content-Type', 'application/json');
    }
    try {
      return await fetch(`${this.options.baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? null : JSON.stringify(body),
      });
    } catch {
      throw ApiError.network();
    }
  }
}
