import { Module } from '@nestjs/common';

import { PrismaProfileRepository } from './prisma-profile.repository.ts';
import { ProfileController } from './profile.controller.ts';
import { ProfileRepository } from './profile.repository.ts';
import { ProfileService } from './profile.service.ts';

@Module({
  controllers: [ProfileController],
  providers: [ProfileService, { provide: ProfileRepository, useClass: PrismaProfileRepository }],
  exports: [ProfileService],
})
export class ProfileModule {}
