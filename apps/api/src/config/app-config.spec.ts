import { describe, expect, it } from '@jest/globals';

import { AppConfig, InvalidConfigError } from './app-config.ts';

const DATABASE_URL = 'postgresql://user:pass@localhost:5433/db';

function problemsOf(env: Record<string, string>): readonly string[] {
  try {
    AppConfig.fromEnv(env);
  } catch (error) {
    if (error instanceof InvalidConfigError) return error.problems;
    throw error;
  }
  throw new Error('expected InvalidConfigError');
}

describe('AppConfig.fromEnv', () => {
  it('reads valid settings', () => {
    const config = AppConfig.fromEnv({ DATABASE_URL, PORT: '4000' });

    expect(config.databaseUrl).toBe(DATABASE_URL);
    expect(config.port).toBe(4000);
  });

  it('defaults PORT to 3000', () => {
    expect(AppConfig.fromEnv({ DATABASE_URL }).port).toBe(3000);
  });

  it('rejects a non-PostgreSQL database URL', () => {
    expect(problemsOf({ DATABASE_URL: 'mysql://localhost/db' })).toEqual([
      'DATABASE_URL: must be a postgresql:// URL',
    ]);
  });

  it('reports every problem at once', () => {
    const problems = problemsOf({ PORT: 'not-a-number' });

    expect(problems).toHaveLength(2);
    expect(problems[0]).toBe('DATABASE_URL: is required');
    expect(problems[1]).toMatch(/^PORT:/);
  });
});
