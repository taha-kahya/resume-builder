import { Module } from '@nestjs/common';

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
    { provide: DocumentsRepository, useClass: PrismaDocumentsRepository },
  ],
})
export class DocumentsModule {}
