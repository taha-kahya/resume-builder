import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

import type { AuthenticatedRequest, AuthenticatedUser } from './authenticated-user.ts';
import { UnauthenticatedError } from './unauthenticated.error.ts';

/** The authenticated user of a protected route: `me(@CurrentUser() user: AuthenticatedUser)`. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    // Only missing if used on a @Public() route by mistake.
    if (user === undefined) {
      throw new UnauthenticatedError();
    }
    return user;
  },
);
