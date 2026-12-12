import { describe, expect, it } from 'vitest';

import { ApiError } from '../shared/api/index.ts';
import { isRetryable } from './query-client.ts';

const apiError = (status: number) => new ApiError({ status, code: 'X', message: 'x' });

describe('isRetryable', () => {
  it.each([
    [ApiError.network(), true],
    [apiError(503), true],
    [apiError(404), false],
    [apiError(401), false],
    [apiError(400), false],
  ])('%s → %s', (error, expected) => {
    expect(isRetryable(error)).toBe(expected);
  });
});
