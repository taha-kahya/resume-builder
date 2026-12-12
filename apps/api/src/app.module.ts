import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';

import { AuthModule } from './auth/auth.module.ts';
import { DomainErrorFilter } from './common/domain-error.filter.ts';
import { DocumentsModule } from './documents/documents.module.ts';
import { ConfigModule } from './config/config.module.ts';
import { HealthModule } from './health/health.module.ts';
import { PrismaModule } from './prisma/prisma.module.ts';
import { ProfileModule } from './profile/profile.module.ts';
import { RevisionsModule } from './revisions/revisions.module.ts';

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    HealthModule,
    AuthModule,
    ProfileModule,
    DocumentsModule,
    RevisionsModule,
  ],
  providers: [{ provide: APP_FILTER, useClass: DomainErrorFilter }],
})
export class AppModule {}
