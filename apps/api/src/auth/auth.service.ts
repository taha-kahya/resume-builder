import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AccessTokenResponse, Credentials, CurrentUser } from '@resume-builder/core';

import { NotFoundError } from '../common/domain-error.ts';

import type { User } from '../users/user.ts';
import { UsersService } from '../users/users.service.ts';
import type { AccessTokenPayload } from './access-token.ts';
import { InvalidCredentialsError } from './invalid-credentials.error.ts';
import { PasswordHasher } from './password-hasher.ts';

@Injectable()
export class AuthService {
  /** Compared against when the email is unknown, so both failures take as long. */
  private dummyHash: Promise<string> | undefined;

  constructor(
    private readonly users: UsersService,
    private readonly passwords: PasswordHasher,
    private readonly jwt: JwtService,
  ) {}

  /** Creates an account with an empty profile and logs it in. */
  async register({ email, password }: Credentials): Promise<AccessTokenResponse> {
    const passwordHash = await this.passwords.hash(password);
    const user = await this.users.create({ email, passwordHash });
    return this.issueToken(user);
  }

  async login({ email, password }: Credentials): Promise<AccessTokenResponse> {
    const user = await this.users.findByEmail(email);
    const hash = user?.passwordHash ?? (await this.getDummyHash());
    const matches = await this.passwords.verify(password, hash);
    if (user === null || !matches) {
      throw new InvalidCredentialsError();
    }
    return this.issueToken(user);
  }

  async currentUser(userId: string): Promise<CurrentUser> {
    const user = await this.users.findById(userId);
    if (user === null) {
      throw new NotFoundError('User');
    }
    return { id: user.id, email: user.email };
  }

  private async issueToken(user: User): Promise<AccessTokenResponse> {
    const payload: AccessTokenPayload = { sub: user.id };
    return { accessToken: await this.jwt.signAsync(payload) };
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= this.passwords.hash('dummy-password-for-timing');
    return this.dummyHash;
  }
}
