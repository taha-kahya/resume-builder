import { Module } from '@nestjs/common';

import { JsonResumeController } from './json-resume.controller.ts';
import { JsonResumeService } from './json-resume.service.ts';
import { PrismaProfileRepository } from './prisma-profile.repository.ts';
import { ProfileController } from './profile.controller.ts';
import { ProfileRepository } from './profile.repository.ts';
import { ProfileService } from './profile.service.ts';

@Module({
  controllers: [ProfileController, JsonResumeController],
  providers: [
    ProfileService,
    JsonResumeService,
    { provide: ProfileRepository, useClass: PrismaProfileRepository },
  ],
  exports: [ProfileService],
})
export class ProfileModule {}
