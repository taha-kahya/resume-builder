import { BadRequestException, type PipeTransform } from '@nestjs/common';
import type { z } from 'zod';

import type { ErrorBody } from './domain-error.filter.ts';

export interface ValidationErrorBody extends ErrorBody {
  issues: { path: string; message: string }[];
}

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
      const body: ValidationErrorBody = {
        statusCode: 400,
        error: 'Validation',
        message: 'The request is invalid.',
        issues: result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      };
      throw new BadRequestException(body);
    }
    return result.data;
  }
}
