import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  credentialsSchema,
  type AccessTokenResponse,
  type Credentials,
} from '@resume-builder/core';

import { ZodValidationPipe } from '../common/zod-validation.pipe.ts';
import { AuthService } from './auth.service.ts';

const credentialsPipe = new ZodValidationPipe(credentialsSchema);

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  register(@Body(credentialsPipe) credentials: Credentials): Promise<AccessTokenResponse> {
    return this.auth.register(credentials);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body(credentialsPipe) credentials: Credentials): Promise<AccessTokenResponse> {
    return this.auth.login(credentials);
  }
}
