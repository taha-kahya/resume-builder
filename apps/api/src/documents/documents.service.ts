import { randomUUID } from 'node:crypto';

import { Injectable } from '@nestjs/common';
import {
  createDocumentContent,
  ResumeDocument,
  UnknownProfileEntryError,
  validateDocument,
  type DocumentDetails,
  type DocumentSummary,
  type NewDocumentRequest,
  type Profile,
  type SaveDocument,
  type ValidationReport,
} from '@resume-builder/core';

import { Clock } from '../common/clock.ts';
import { NotFoundError } from '../common/domain-error.ts';
import { ValidationError } from '../common/validation.error.ts';
import { ProfileService } from '../profile/profile.service.ts';
import { DocumentsRepository } from './documents.repository.ts';

const DOCUMENT = 'Document';

/** The user's CVs. Content is built from the profile on creation, then edited independently. */
@Injectable()
export class DocumentsService {
  constructor(
    private readonly documents: DocumentsRepository,
    private readonly profile: ProfileService,
    private readonly clock: Clock,
  ) {}

  list(userId: string): Promise<DocumentSummary[]> {
    return this.documents.list(userId);
  }

  async get(userId: string, documentId: string): Promise<DocumentDetails> {
    return orNotFound(await this.documents.find(userId, documentId));
  }

  /** Throws NotFoundError unless the user has this document. */
  async assertOwned(userId: string, documentId: string): Promise<void> {
    if (!(await this.documents.exists(userId, documentId))) {
      throw new NotFoundError(DOCUMENT);
    }
  }

  /** Copies the personal details and the selected profile entries into a new document. */
  async create(
    userId: string,
    { title, ...options }: NewDocumentRequest,
  ): Promise<DocumentDetails> {
    const profile = await this.profile.get(userId);
    const content = buildContent(profile, options);
    return this.documents.create(userId, { title, content });
  }

  /**
   * Copies a document to tailor it for another application. The stored document
   * is the prototype: it clones itself (new ids, "Copy of …"), and the copy is
   * saved as a new document. Revisions are not copied.
   */
  async duplicate(userId: string, documentId: string): Promise<DocumentDetails> {
    const original = await this.get(userId, documentId);
    const { id, title, content } = ResumeDocument.fromRecord(original, randomUUID).clone();
    return this.documents.create(userId, { id, title, content });
  }

  /** Throws StaleWriteError if `save.version` is not the stored version. */
  async save(userId: string, documentId: string, save: SaveDocument): Promise<DocumentDetails> {
    return orNotFound(await this.documents.save(userId, documentId, save));
  }

  /** Runs the validation chain from core on the stored document. */
  async validate(userId: string, documentId: string): Promise<ValidationReport> {
    const { content } = await this.get(userId, documentId);
    return { findings: validateDocument(content, this.clock.now()) };
  }

  async delete(userId: string, documentId: string): Promise<void> {
    if (!(await this.documents.delete(userId, documentId))) {
      throw new NotFoundError(DOCUMENT);
    }
  }
}

function buildContent(profile: Profile, options: Omit<NewDocumentRequest, 'title'>) {
  try {
    return createDocumentContent(profile, options, randomUUID);
  } catch (error) {
    if (error instanceof UnknownProfileEntryError) {
      throw new ValidationError([
        { path: 'profileEntryIds', message: `unknown profile entry "${error.profileEntryId}"` },
      ]);
    }
    throw error;
  }
}

function orNotFound(document: DocumentDetails | null): DocumentDetails {
  if (document === null) {
    throw new NotFoundError(DOCUMENT);
  }
  return document;
}
