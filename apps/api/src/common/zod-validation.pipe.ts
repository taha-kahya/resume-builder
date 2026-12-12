import type { PipeTransform } from '@nestjs/common';
import type { z } from 'zod';

import { ValidationError } from './validation.error.ts';

/**
 * Validates a request value with a Zod schema (usually one from core) and
 * returns the parsed value. Invalid input gets a 400 that lists every problem.
 *
 *   @Body(new ZodValidationPipe(personalInfoSchema)) personal: PersonalInfo
 */
export class ZodValidationPipe<Schema extends z.ZodType> implements PipeTransform<
  unknown,
  z.output<Schema>
> {
  constructor(private readonly schema: Schema) {}

  transform(value: unknown): z.output<Schema> {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw ValidationError.fromZod(result.error);
    }
    return result.data;
  }
}
