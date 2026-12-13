import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env.CI);
const WEB_URL = 'http://localhost:5173';

/**
 * Runs the real web app against the real API and database (docs/development.md#end-to-end-tests).
 * Locally the servers from `pnpm dev` are reused when they are running; on CI they are started here.
 */
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  // Every test renders PDFs in the browser, which is CPU-heavy; a few workers are enough.
  workers: isCI ? 2 : 3,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: WEB_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // Needs the core and API builds (`pnpm build`) and a migrated database.
      command: 'pnpm --filter @resume-builder/api start',
      url: 'http://localhost:3000/api/health',
      reuseExistingServer: !isCI,
      cwd: '..',
    },
    {
      // The dev server proxies /api to the API, as in development.
      command: 'pnpm --filter @resume-builder/web dev',
      url: WEB_URL,
      reuseExistingServer: !isCI,
      cwd: '..',
    },
  ],
});
