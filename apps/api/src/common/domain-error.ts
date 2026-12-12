/** How a domain error should be reported; the filter maps each kind to an HTTP status. */
export type DomainErrorKind = 'invalid' | 'unauthorized' | 'not-found' | 'conflict';

/**
 * Base class for errors thrown by services. Services don't know about HTTP:
 * DomainErrorFilter turns these into responses.
 */
export abstract class DomainError extends Error {
  abstract readonly kind: DomainErrorKind;
  /** Short machine-readable name, e.g. "StaleWrite". */
  abstract readonly code: string;

  /** Extra fields for the response body, e.g. the problems of a validation error. */
  details(): Record<string, unknown> {
    return {};
  }
}

/** A resource doesn't exist, or belongs to another user (which must look the same). */
export class NotFoundError extends DomainError {
  readonly kind = 'not-found';
  readonly code = 'NotFound';

  constructor(resource: string) {
    super(`${resource} not found.`);
  }
}
