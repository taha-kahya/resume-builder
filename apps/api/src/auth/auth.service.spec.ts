import { beforeEach, describe, expect, it } from '@jest/globals';
import { JwtService } from '@nestjs/jwt';

import { FakePasswordHasher } from '../../test/fakes/fake-password-hasher.ts';
import { InMemoryUsersRepository } from '../../test/fakes/in-memory-users.repository.ts';
import { EmailTakenError } from '../users/email-taken.error.ts';
import { UsersService } from '../users/users.service.ts';
import type { AccessTokenPayload } from './access-token.ts';
import { AuthService } from './auth.service.ts';
import { InvalidCredentialsError } from './invalid-credentials.error.ts';

const credentials = { email: 'ada@example.com', password: 'correct horse' };

describe('AuthService', () => {
  const jwt = new JwtService({ secret: 'unit-test-secret' });
  let users: UsersService;
  let auth: AuthService;

  beforeEach(() => {
    users = new UsersService(new InMemoryUsersRepository());
    auth = new AuthService(users, new FakePasswordHasher(), jwt);
  });

  const subjectOf = (token: string) => jwt.verify<AccessTokenPayload & object>(token).sub;

  it('registers a user with a hashed password and returns a token for them', async () => {
    const { accessToken } = await auth.register(credentials);

    const user = await users.findByEmail(credentials.email);
    expect(user?.passwordHash).not.toBe(credentials.password);
    expect(subjectOf(accessToken)).toBe(user?.id);
  });

  it('rejects registering a taken email', async () => {
    await auth.register(credentials);

    await expect(auth.register(credentials)).rejects.toThrow(EmailTakenError);
  });

  it('logs in with the right password, ignoring the email case', async () => {
    await auth.register(credentials);

    const { accessToken } = await auth.login({ ...credentials, email: 'ADA@example.com' });

    expect(subjectOf(accessToken)).toBe((await users.findByEmail(credentials.email))?.id);
  });

  it('gives the same error for a wrong password and an unknown email', async () => {
    await auth.register(credentials);

    await expect(auth.login({ ...credentials, password: 'wrong password' })).rejects.toThrow(
      InvalidCredentialsError,
    );
    await expect(auth.login({ ...credentials, email: 'nobody@example.com' })).rejects.toThrow(
      InvalidCredentialsError,
    );
  });
});
