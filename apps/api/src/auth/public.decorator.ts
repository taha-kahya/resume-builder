import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Opts a route (or a whole controller) out of authentication. Every other route needs a token. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
