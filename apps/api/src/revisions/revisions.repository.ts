import type {
  NewRevisionRequest,
  RevisionDetails,
  RevisionKind,
  RevisionSummary,
} from '@resume-builder/core';

/**
 * Storage for revisions. Callers check that the document belongs to the user
 * first; every method is scoped by documentId, so a revision of another
 * document behaves exactly like a missing one.
 */
export abstract class RevisionsRepository {
  /** Newest first. */
  abstract list(documentId: string): Promise<RevisionSummary[]>;
  abstract find(documentId: string, revisionId: string): Promise<RevisionDetails | null>;
  abstract create(documentId: string, revision: NewRevisionRequest): Promise<RevisionSummary>;
  /** False if not found. */
  abstract delete(documentId: string, revisionId: string): Promise<boolean>;
  /** Deletes all but the newest `keep` revisions of a kind. */
  abstract deleteOldest(documentId: string, kind: RevisionKind, keep: number): Promise<void>;
}
