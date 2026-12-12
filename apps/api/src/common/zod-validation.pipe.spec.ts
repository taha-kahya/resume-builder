import { describe, expect, it } from '@jest/globals';
import { z } from 'zod';

import { ValidationError } from './validation.error.ts';
import { ZodValidationPipe } from './zod-validation.pipe.ts';

const pipe = new ZodValidationPipe(
  z.object({ name: z.string().min(1), age: z.number().int().min(0) }),
);

describe('ZodValidationPipe', () => {
  it('returns the parsed value, without unknown keys', () => {
    expect(pipe.transform({ name: 'Ada', age: 36, admin: true })).toEqual({ name: 'Ada', age: 36 });
  });

  it('rejects invalid input with a validation error listing every problem', () => {
    let error: unknown;
    try {
      pipe.transform({ name: '', age: -1 });
    } catch (caught) {
      error = caught;
    }

    expect(error).toBeInstanceOf(ValidationError);
    expect((error as ValidationError).issues.map((issue) => issue.path)).toEqual(['name', 'age']);
  });
});
