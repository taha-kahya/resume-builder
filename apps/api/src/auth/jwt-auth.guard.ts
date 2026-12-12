import { Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';

import type { AccessTokenPayload } from './access-token.ts';
import type { AuthenticatedRequest } from './authenticated-user.ts';
import { IS_PUBLIC_KEY } from './public.decorator.ts';
import { UnauthenticatedError } from './unauthenticated.error.ts';

/**
 * Registered globally: every route requires a valid "Authorization: Bearer <token>"
 * header unless it is marked @Public(). A new endpoint is therefore protected by default.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (this.isPublic(context)) {
      return true;
    }
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const payload = await this.verify(bearerToken(request));
    request.user = { id: payload.sub };
    return true;
  }

  private isPublic(context: ExecutionContext): boolean {
    return (
      this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) === true
    );
  }

  private async verify(token: string | undefined): Promise<AccessTokenPayload> {
    if (token === undefined) {
      throw new UnauthenticatedError();
    }
    try {
      return await this.jwt.verifyAsync<AccessTokenPayload & object>(token);
    } catch {
      throw new UnauthenticatedError();
    }
  }
}

function bearerToken(request: AuthenticatedRequest): string | undefined {
  const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
  return scheme === 'Bearer' && token ? token : undefined;
}
