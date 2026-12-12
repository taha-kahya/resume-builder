import { afterAll, describe, expect, it } from '@jest/globals';
import { emptyPersonalInfo } from '@resume-builder/core';

import { uniqueEmail } from '../../test/unique.ts';
import { AppConfig } from '../config/app-config.ts';
import { PrismaService } from '../prisma/prisma.service.ts';
import { EmailTakenError } from './email-taken.error.ts';
import { PrismaUsersRepository } from './prisma-users.repository.ts';

describe('PrismaUsersRepository (integration)', () => {
  const prisma = new PrismaService(AppConfig.fromEnv(process.env));
  const repository = new PrismaUsersRepository(prisma);

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('creates a user that can be found by email and by id', async () => {
    const user = await repository.create({ email: uniqueEmail(), passwordHash: 'hash' });

    await expect(repository.findByEmail(user.email)).resolves.toEqual(user);
    await expect(repository.findById(user.id)).resolves.toEqual(user);
  });

  it('creates an empty profile along with the user', async () => {
    const user = await repository.create({ email: uniqueEmail(), passwordHash: 'hash' });

    const profile = await prisma.profile.findUnique({ where: { userId: user.id } });

    expect(profile?.personal).toEqual(emptyPersonalInfo());
    expect(profile?.personalVersion).toBe(1);
  });

  it('rejects a registered email', async () => {
    const email = uniqueEmail();
    await repository.create({ email, passwordHash: 'hash' });

    await expect(repository.create({ email, passwordHash: 'other' })).rejects.toThrow(
      EmailTakenError,
    );
  });

  it('returns null for unknown users', async () => {
    await expect(repository.findByEmail(uniqueEmail())).resolves.toBeNull();
  });
});
