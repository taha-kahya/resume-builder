import { DomainError } from '../common/domain-error.ts';

export class EmailTakenError extends DomainError {
  readonly kind = 'conflict';
  readonly code = 'EmailTaken';

  constructor() {
    super('An account with this email already exists.');
  }
}
