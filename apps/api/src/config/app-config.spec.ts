import { describe, expect, it } from '@jest/globals';

import { AppConfig, InvalidConfigError } from './app-config.ts';

const DATABASE_URL = 'postgresql://user:pass@localhost:5433/db';
const JWT_SECRET = 'x'.repeat(32);
const valid = { DATABASE_URL, JWT_SECRET };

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
    const config = AppConfig.fromEnv({ ...valid, PORT: '4000', JWT_EXPIRES_IN: '15m' });

    expect(config.databaseUrl).toBe(DATABASE_URL);
    expect(config.port).toBe(4000);
    expect(config.jwtSecret).toBe(JWT_SECRET);
    expect(config.jwtExpiresInSeconds).toBe(900);
  });

  it('defaults PORT to 3000 and tokens to 24 hours', () => {
    const config = AppConfig.fromEnv(valid);

    expect(config.port).toBe(3000);
    expect(config.jwtExpiresInSeconds).toBe(24 * 60 * 60);
  });

  it('rejects a short JWT secret and a malformed duration', () => {
    expect(problemsOf({ DATABASE_URL, JWT_SECRET: 'short', JWT_EXPIRES_IN: '1 day' })).toEqual([
      expect.stringMatching(/^JWT_SECRET: must be at least 32 characters/),
      'JWT_EXPIRES_IN: must be a duration like 15m, 24h or 7d',
    ]);
  });

  it('rejects a non-PostgreSQL database URL', () => {
    expect(problemsOf({ ...valid, DATABASE_URL: 'mysql://localhost/db' })).toEqual([
      'DATABASE_URL: must be a postgresql:// URL',
    ]);
  });

  it('reports every problem at once', () => {
    const problems = problemsOf({ PORT: 'not-a-number' });

    expect(problems).toEqual([
      'DATABASE_URL: is required',
      expect.stringMatching(/^PORT:/),
      'JWT_SECRET: is required',
    ]);
  });
});
