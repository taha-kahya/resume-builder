import { afterAll, describe, expect, it } from '@jest/globals';

import { AppConfig } from '../config/app-config.ts';
import { PrismaService } from './prisma.service.ts';

describe('PrismaService (integration)', () => {
  const prisma = new PrismaService(AppConfig.fromEnv(process.env));

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('connects to the migrated test database', async () => {
    const [row] = await prisma.$queryRaw<{ name: string }[]>`select current_database() as name`;

    expect(row?.name).toBe('resume_builder_test');
    await expect(prisma.user.count()).resolves.toBeGreaterThanOrEqual(0);
  });
});
