import { beforeEach, describe, expect, it } from '@jest/globals';

import { InMemoryUsersRepository } from '../../test/fakes/in-memory-users.repository.ts';
import { EmailTakenError } from './email-taken.error.ts';
import { UsersService } from './users.service.ts';

describe('UsersService', () => {
  let service: UsersService;

  beforeEach(() => {
    service = new UsersService(new InMemoryUsersRepository());
  });

  it('stores emails in lowercase, without surrounding spaces', async () => {
    const user = await service.create({ email: '  Ada@Example.COM ', passwordHash: 'hash' });

    expect(user.email).toBe('ada@example.com');
  });

  it('finds users by email regardless of case', async () => {
    const user = await service.create({ email: 'ada@example.com', passwordHash: 'hash' });

    await expect(service.findByEmail('ADA@example.com')).resolves.toEqual(user);
  });

  it('rejects an email that differs only in case from a registered one', async () => {
    await service.create({ email: 'ada@example.com', passwordHash: 'hash' });

    await expect(
      service.create({ email: 'Ada@Example.com', passwordHash: 'other' }),
    ).rejects.toThrow(EmailTakenError);
  });
});
