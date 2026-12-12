import { z } from 'zod';

export const MIN_PASSWORD_LENGTH = 8;
/** bcrypt only uses the first 72 bytes of a password. */
export const MAX_PASSWORD_LENGTH = 72;

/** Email and password, for registering and logging in. */
export const credentialsSchema = z.object({
  email: z.email('must be a valid email address').max(254),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH, `must be at least ${String(MIN_PASSWORD_LENGTH)} characters`)
    .max(MAX_PASSWORD_LENGTH, `must be at most ${String(MAX_PASSWORD_LENGTH)} characters`),
});
export type Credentials = z.infer<typeof credentialsSchema>;

/** Returned by register and login. */
export interface AccessTokenResponse {
  accessToken: string;
}

/** The logged-in user, as returned by GET /auth/me. */
export interface CurrentUser {
  id: string;
  email: string;
}
