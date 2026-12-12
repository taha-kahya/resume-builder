import { DomainError } from '../common/domain-error.ts';

/** Same error for an unknown email and a wrong password, so accounts can't be probed. */
export class InvalidCredentialsError extends DomainError {
  readonly kind = 'unauthorized';
  readonly code = 'InvalidCredentials';

  constructor() {
    super('Email or password is incorrect.');
  }
}
