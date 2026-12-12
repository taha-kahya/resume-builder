import { Module } from '@nestjs/common';

import { Clock, SystemClock } from '../common/clock.ts';
import { ProfileModule } from '../profile/profile.module.ts';
import { DocumentsController } from './documents.controller.ts';
import { DocumentsRepository } from './documents.repository.ts';
import { DocumentsService } from './documents.service.ts';
import { PrismaDocumentsRepository } from './prisma-documents.repository.ts';

@Module({
  imports: [ProfileModule],
  controllers: [DocumentsController],
  providers: [
    DocumentsService,
    { provide: Clock, useClass: SystemClock },
    { provide: DocumentsRepository, useClass: PrismaDocumentsRepository },
  ],
  exports: [DocumentsService],
})
export class DocumentsModule {}
