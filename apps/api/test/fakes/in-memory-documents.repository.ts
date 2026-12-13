import { randomUUID } from 'node:crypto';

import {
  documentIdSchema,
  type DocumentDetails,
  type DocumentSummary,
  type SaveDocument,
} from '@resume-builder/core';

import {
  DocumentsRepository,
  type DocumentDraft,
} from '../../src/documents/documents.repository.ts';
import { StaleWriteError } from '../../src/documents/stale-write.error.ts';

type StoredDocument = DocumentDetails & { userId: string };

/** A DocumentsRepository for unit tests: same contract, kept in memory. */
export class InMemoryDocumentsRepository extends DocumentsRepository {
  private readonly documents = new Map<string, StoredDocument>();
  private clock = 0;

  list(userId: string): Promise<DocumentSummary[]> {
    const summaries = [...this.documents.values()]
      .filter((document) => document.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map(({ id, title, content, updatedAt }) => ({
        id,
        title,
        application: { company: content.application.company, role: content.application.role },
        layout: content.layout.id,
        updatedAt,
      }));
    return Promise.resolve(summaries);
  }

  find(userId: string, documentId: string): Promise<DocumentDetails | null> {
    const document = this.owned(userId, documentId);
    return Promise.resolve(document ? withoutOwner(document) : null);
  }

  exists(userId: string, documentId: string): Promise<boolean> {
    return Promise.resolve(this.owned(userId, documentId) !== undefined);
  }

  create(userId: string, { id, title, content }: DocumentDraft): Promise<DocumentDetails> {
    const now = this.tick();
    const document = {
      id: id ?? documentIdSchema.parse(randomUUID()),
      userId,
      title,
      content,
      version: 1,
      createdAt: now,
      updatedAt: now,
    };
    this.documents.set(document.id, document);
    return Promise.resolve(withoutOwner(document));
  }

  save(userId: string, documentId: string, save: SaveDocument): Promise<DocumentDetails | null> {
    const document = this.owned(userId, documentId);
    if (document === undefined) {
      return Promise.resolve(null);
    }
    if (document.version !== save.version) {
      return Promise.reject(new StaleWriteError());
    }
    const saved = {
      ...document,
      title: save.title,
      content: save.content,
      version: document.version + 1,
      updatedAt: this.tick(),
    };
    this.documents.set(documentId, saved);
    return Promise.resolve(withoutOwner(saved));
  }

  delete(userId: string, documentId: string): Promise<boolean> {
    const document = this.owned(userId, documentId);
    return Promise.resolve(document !== undefined && this.documents.delete(documentId));
  }

  private owned(userId: string, documentId: string): StoredDocument | undefined {
    const document = this.documents.get(documentId);
    return document?.userId === userId ? document : undefined;
  }

  /** Strictly increasing timestamps, so ordering by updatedAt is deterministic. */
  private tick(): string {
    this.clock += 1;
    return new Date(Date.UTC(2026, 0, 1, 0, 0, this.clock)).toISOString();
  }
}

function withoutOwner({ userId: _userId, ...document }: StoredDocument): DocumentDetails {
  return document;
}
