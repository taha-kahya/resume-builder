import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
  // Absent in tests that opt into the Node environment.
  if (typeof localStorage !== 'undefined') {
    localStorage.clear();
  }
  vi.unstubAllGlobals();
});
