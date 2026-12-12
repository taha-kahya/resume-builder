import { describe, expect, it } from '@jest/globals';
import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';

import { ZodValidationPipe } from './zod-validation.pipe.ts';

const pipe = new ZodValidationPipe(
  z.object({ name: z.string().min(1), age: z.number().int().min(0) }),
);

function errorOf(value: unknown): unknown {
  try {
    pipe.transform(value);
  } catch (error) {
    return error;
  }
  throw new Error('expected the pipe to throw');
}

describe('ZodValidationPipe', () => {
  it('returns the parsed value, without unknown keys', () => {
    expect(pipe.transform({ name: 'Ada', age: 36, admin: true })).toEqual({ name: 'Ada', age: 36 });
  });

  it('rejects invalid input with a 400 listing every problem', () => {
    const error = errorOf({ name: '', age: -1 });

    expect(error).toBeInstanceOf(BadRequestException);
    expect((error as BadRequestException).getResponse()).toEqual({
      statusCode: 400,
      error: 'Validation',
      message: 'The request is invalid.',
      issues: [
        { path: 'name', message: expect.any(String) },
        { path: 'age', message: expect.any(String) },
      ],
    });
  });
});
