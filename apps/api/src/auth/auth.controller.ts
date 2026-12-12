import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  credentialsSchema,
  type AccessTokenResponse,
  type Credentials,
  type CurrentUser as CurrentUserResponse,
} from '@resume-builder/core';

import { ZodValidationPipe } from '../common/zod-validation.pipe.ts';
import { AuthService } from './auth.service.ts';
import type { AuthenticatedUser } from './authenticated-user.ts';
import { CurrentUser } from './current-user.decorator.ts';
import { Public } from './public.decorator.ts';

const credentialsPipe = new ZodValidationPipe(credentialsSchema);

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post('register')
  register(@Body(credentialsPipe) credentials: Credentials): Promise<AccessTokenResponse> {
    return this.auth.register(credentials);
  }

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body(credentialsPipe) credentials: Credentials): Promise<AccessTokenResponse> {
    return this.auth.login(credentials);
  }

  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser): Promise<CurrentUserResponse> {
    return this.auth.currentUser(user.id);
  }
}
