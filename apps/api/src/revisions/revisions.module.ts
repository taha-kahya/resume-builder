import { Module } from '@nestjs/common';

import { DocumentsModule } from '../documents/documents.module.ts';
import { PrismaRevisionsRepository } from './prisma-revisions.repository.ts';
import { RevisionsController } from './revisions.controller.ts';
import { RevisionsRepository } from './revisions.repository.ts';
import { RevisionsService } from './revisions.service.ts';

@Module({
  imports: [DocumentsModule],
  controllers: [RevisionsController],
  providers: [
    RevisionsService,
    { provide: RevisionsRepository, useClass: PrismaRevisionsRepository },
  ],
})
export class RevisionsModule {}
