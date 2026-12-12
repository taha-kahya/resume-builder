import type { Request } from 'express';

/** The user a request was authenticated as. */
export interface AuthenticatedUser {
  id: string;
}

/** A request after JwtAuthGuard ran; `user` is set on every non-public route. */
export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}
