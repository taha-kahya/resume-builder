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
} from '@nestjs/common';
import {
  newRevisionSchema,
  type NewRevisionRequest,
  type RevisionDetails,
  type RevisionSummary,
} from '@resume-builder/core';

import type { AuthenticatedUser } from '../auth/authenticated-user.ts';
import { CurrentUser } from '../auth/current-user.decorator.ts';
import { ZodValidationPipe } from '../common/zod-validation.pipe.ts';
import { RevisionsService } from './revisions.service.ts';

@Controller('documents/:documentId/revisions')
export class RevisionsController {
  constructor(private readonly revisions: RevisionsService) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Param('documentId', ParseUUIDPipe) documentId: string,
  ): Promise<RevisionSummary[]> {
    return this.revisions.list(user.id, documentId);
  }

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @Body(new ZodValidationPipe(newRevisionSchema)) revision: NewRevisionRequest,
  ): Promise<RevisionSummary> {
    return this.revisions.create(user.id, documentId, revision);
  }

  @Get(':revisionId')
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @Param('revisionId', ParseUUIDPipe) revisionId: string,
  ): Promise<RevisionDetails> {
    return this.revisions.get(user.id, documentId, revisionId);
  }

  @Delete(':revisionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @CurrentUser() user: AuthenticatedUser,
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @Param('revisionId', ParseUUIDPipe) revisionId: string,
  ): Promise<void> {
    return this.revisions.delete(user.id, documentId, revisionId);
  }
}
