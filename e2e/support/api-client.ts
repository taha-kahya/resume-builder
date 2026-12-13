import type { APIRequestContext } from '@playwright/test';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * Calls the API as one user, through the web server's /api proxy, the same way the app does.
 * Tests use it to set up data quickly and to change it "elsewhere", e.g. from another tab.
 */
export class ApiClient {
  constructor(
    private readonly request: APIRequestContext,
    readonly accessToken: string,
  ) {}

  /** Registers a new account and returns a client logged in as it. */
  static async register(request: APIRequestContext, email: string, password: string) {
    const response = await request.post('/api/auth/register', { data: { email, password } });
    const { accessToken } = (await ApiClient.read(response, 'register')) as {
      accessToken: string;
    };
    return new ApiClient(request, accessToken);
  }

  async send<T>(method: Method, path: string, data?: unknown): Promise<T> {
    const response = await this.request.fetch(`/api${path}`, {
      method,
      headers: { authorization: `Bearer ${this.accessToken}` },
      ...(data === undefined ? {} : { data }),
    });
    return (await ApiClient.read(response, `${method} ${path}`)) as T;
  }

  private static async read(
    response: Awaited<ReturnType<APIRequestContext['fetch']>>,
    what: string,
  ): Promise<unknown> {
    if (!response.ok()) {
      throw new Error(`${what} failed: ${String(response.status())} ${await response.text()}`);
    }
    return response.status() === 204 ? undefined : response.json();
  }
}
