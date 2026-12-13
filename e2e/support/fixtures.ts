import { test as base } from '@playwright/test';

import { ApiClient } from './api-client.ts';

/** Where the web app keeps the session (apps/web/src/shared/api/token-store.ts). */
const TOKEN_STORAGE_KEY = 'resume-builder.access-token';

export interface Account {
  email: string;
  password: string;
  api: ApiClient;
}

/** A unique address, so tests can run in parallel against a database that already has data. */
export function uniqueEmail(): string {
  return `e2e-${String(Date.now())}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

export const PASSWORD = 'e2e-password-1';

export const test = base.extend<{ account: Account }>({
  /** A fresh account, with the page already logged in as it. */
  account: async ({ page, request }, use) => {
    const email = uniqueEmail();
    const api = await ApiClient.register(request, email, PASSWORD);
    await page.addInitScript(
      ([key, token]) => {
        localStorage.setItem(key, token);
      },
      [TOKEN_STORAGE_KEY, api.accessToken] as const,
    );
    await use({ email, password: PASSWORD, api });
  },
});

export { expect } from '@playwright/test';
