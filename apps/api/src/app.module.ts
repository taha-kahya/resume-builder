import { Module } from '@nestjs/common';

import { ConfigModule } from './config/config.module.ts';
import { HealthModule } from './health/health.module.ts';
import { PrismaModule } from './prisma/prisma.module.ts';

@Module({
  imports: [ConfigModule, PrismaModule, HealthModule],
})
export class AppModule {}
