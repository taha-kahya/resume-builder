import { Injectable } from '@nestjs/common';
import {
  MAX_AUTOMATIC_REVISIONS,
  type NewRevisionRequest,
  type RevisionDetails,
  type RevisionSummary,
} from '@resume-builder/core';

import { NotFoundError } from '../common/domain-error.ts';
import { DocumentsService } from '../documents/documents.service.ts';
import { RevisionsRepository } from './revisions.repository.ts';

const REVISION = 'Revision';

/**
 * Saved versions of a user's documents: the persistent caretaker of the
 * Memento pattern. It stores and returns snapshots without interpreting them.
 */
@Injectable()
export class RevisionsService {
  constructor(
    private readonly revisions: RevisionsRepository,
    private readonly documents: DocumentsService,
  ) {}

  async list(userId: string, documentId: string): Promise<RevisionSummary[]> {
    await this.documents.assertOwned(userId, documentId);
    return this.revisions.list(documentId);
  }

  async get(userId: string, documentId: string, revisionId: string): Promise<RevisionDetails> {
    await this.documents.assertOwned(userId, documentId);
    const revision = await this.revisions.find(documentId, revisionId);
    if (revision === null) {
      throw new NotFoundError(REVISION);
    }
    return revision;
  }

  /** Saves a revision; keeps only the newest automatic ones. */
  async create(
    userId: string,
    documentId: string,
    revision: NewRevisionRequest,
  ): Promise<RevisionSummary> {
    await this.documents.assertOwned(userId, documentId);
    const created = await this.revisions.create(documentId, revision);
    if (revision.kind === 'AUTO') {
      await this.revisions.deleteOldest(documentId, 'AUTO', MAX_AUTOMATIC_REVISIONS);
    }
    return created;
  }

  async delete(userId: string, documentId: string, revisionId: string): Promise<void> {
    await this.documents.assertOwned(userId, documentId);
    if (!(await this.revisions.delete(documentId, revisionId))) {
      throw new NotFoundError(REVISION);
    }
  }
}
