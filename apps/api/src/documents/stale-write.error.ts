import { DomainError } from '../common/domain-error.ts';

/** A save named an older version than the stored one: someone else saved in between. */
export class StaleWriteError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'StaleWrite';

  constructor() {
    super('The document was modified elsewhere.');
  }
}
