import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
} from '@nestjs/common';
import {
  newDocumentSchema,
  saveDocumentSchema,
  type DocumentDetails,
  type DocumentSummary,
  type NewDocumentRequest,
  type SaveDocument,
  type ValidationReport,
} from '@resume-builder/core';

import type { AuthenticatedUser } from '../auth/authenticated-user.ts';
import { CurrentUser } from '../auth/current-user.decorator.ts';
import { ZodValidationPipe } from '../common/zod-validation.pipe.ts';
import { DocumentsService } from './documents.service.ts';

@Controller('documents')
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser): Promise<DocumentSummary[]> {
    return this.documents.list(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(newDocumentSchema)) request: NewDocumentRequest,
  ): Promise<DocumentDetails> {
    return this.documents.create(user.id, request);
  }

  @Get(':id')
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) documentId: string,
  ): Promise<DocumentDetails> {
    return this.documents.get(user.id, documentId);
  }

  @Put(':id')
  save(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) documentId: string,
    @Body(new ZodValidationPipe(saveDocumentSchema)) save: SaveDocument,
  ): Promise<DocumentDetails> {
    return this.documents.save(user.id, documentId, save);
  }

  @Post(':id/duplicate')
  duplicate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) documentId: string,
  ): Promise<DocumentDetails> {
    return this.documents.duplicate(user.id, documentId);
  }

  @Get(':id/validation')
  validate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) documentId: string,
  ): Promise<ValidationReport> {
    return this.documents.validate(user.id, documentId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) documentId: string,
  ): Promise<void> {
    return this.documents.delete(user.id, documentId);
  }
}
