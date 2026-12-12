import type { z } from 'zod';

import { DomainError } from './domain-error.ts';
import type { ErrorBody } from './domain-error.filter.ts';

export interface ValidationIssue {
  /** Dotted path of the invalid value, e.g. "links.0.url". */
  path: string;
  message: string;
}

export interface ValidationErrorBody extends ErrorBody {
  issues: ValidationIssue[];
}

/** Invalid input, with every problem found. Thrown by ZodValidationPipe and by services. */
export class ValidationError extends DomainError {
  readonly kind = 'invalid';
  readonly code = 'Validation';

  constructor(readonly issues: readonly ValidationIssue[]) {
    super('The request is invalid.');
  }

  static fromZod(error: z.ZodError): ValidationError {
    return new ValidationError(
      error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    );
  }

  override details(): Pick<ValidationErrorBody, 'issues'> {
    return { issues: [...this.issues] };
  }
}
