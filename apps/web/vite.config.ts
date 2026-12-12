import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defaultClientConditions } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // Read workspace packages (e.g. @resume-builder/core) from their TypeScript sources.
    conditions: ['source', ...defaultClientConditions],
  },
  server: {
    // In development the API runs on :3000; proxying keeps requests same-origin (no CORS).
    proxy: { '/api': 'http://localhost:3000' },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['src/test/setup.ts'],
    // On GitHub Actions, failures also show as annotations on the run.
    reporters: process.env.GITHUB_ACTIONS ? ['default', 'github-actions'] : ['default'],
  },
});
