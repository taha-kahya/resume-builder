import { DomainError } from '../common/domain-error.ts';

/** No valid access token: missing, malformed, wrongly signed or expired. */
export class UnauthenticatedError extends DomainError {
  readonly kind = 'unauthorized';
  readonly code = 'Unauthenticated';

  constructor() {
    super('Log in to continue.');
  }
}
