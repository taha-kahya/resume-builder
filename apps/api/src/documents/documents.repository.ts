import type {
  DocumentContent,
  DocumentDetails,
  DocumentId,
  DocumentSummary,
  SaveDocument,
} from '@resume-builder/core';

export interface DocumentDraft {
  /** Set for a copy, which gets its id from ResumeDocument.clone; otherwise the database picks one. */
  id?: DocumentId;
  title: string;
  content: DocumentContent;
}

/**
 * Storage for documents. Every method is scoped by userId: another user's
 * document behaves exactly like a missing one.
 */
export abstract class DocumentsRepository {
  /** Most recently updated first. */
  abstract list(userId: string): Promise<DocumentSummary[]>;
  abstract find(userId: string, documentId: string): Promise<DocumentDetails | null>;
  abstract exists(userId: string, documentId: string): Promise<boolean>;
  /** Stores a new document at version 1. */
  abstract create(userId: string, draft: DocumentDraft): Promise<DocumentDetails>;
  /**
   * Replaces title and content and increments the version, if the stored version is
   * `save.version`. Null if not found; throws StaleWriteError if the version is older.
   */
  abstract save(
    userId: string,
    documentId: string,
    save: SaveDocument,
  ): Promise<DocumentDetails | null>;
  /** False if not found. */
  abstract delete(userId: string, documentId: string): Promise<boolean>;
}
