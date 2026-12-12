import { randomUUID } from 'node:crypto';

import {
  revisionIdSchema,
  type NewRevisionRequest,
  type RevisionDetails,
  type RevisionKind,
  type RevisionSummary,
} from '@resume-builder/core';

import { RevisionsRepository } from '../../src/revisions/revisions.repository.ts';

type StoredRevision = RevisionDetails & { documentId: string };

/** A RevisionsRepository for unit tests: same contract, kept in memory. */
export class InMemoryRevisionsRepository extends RevisionsRepository {
  private revisions: StoredRevision[] = [];
  private clock = 0;

  list(documentId: string): Promise<RevisionSummary[]> {
    return Promise.resolve(this.newestFirst(documentId).map(toSummary));
  }

  find(documentId: string, revisionId: string): Promise<RevisionDetails | null> {
    const revision = this.revisions.find(
      (candidate) => candidate.id === revisionId && candidate.documentId === documentId,
    );
    return Promise.resolve(revision ? withoutDocument(revision) : null);
  }

  create(documentId: string, revision: NewRevisionRequest): Promise<RevisionSummary> {
    this.clock += 1;
    const stored = {
      ...revision,
      id: revisionIdSchema.parse(randomUUID()),
      documentId,
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, this.clock)).toISOString(),
    };
    this.revisions.push(stored);
    return Promise.resolve(toSummary(stored));
  }

  delete(documentId: string, revisionId: string): Promise<boolean> {
    const before = this.revisions.length;
    this.revisions = this.revisions.filter(
      (revision) => !(revision.id === revisionId && revision.documentId === documentId),
    );
    return Promise.resolve(this.revisions.length < before);
  }

  deleteOldest(documentId: string, kind: RevisionKind, keep: number): Promise<void> {
    const older = new Set(
      this.newestFirst(documentId)
        .filter((revision) => revision.kind === kind)
        .slice(keep),
    );
    this.revisions = this.revisions.filter((revision) => !older.has(revision));
    return Promise.resolve();
  }

  private newestFirst(documentId: string): StoredRevision[] {
    return this.revisions
      .filter((revision) => revision.documentId === documentId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

function toSummary({ id, kind, label, createdAt }: RevisionSummary): RevisionSummary {
  return { id, kind, label, createdAt };
}

function withoutDocument({
  documentId: _documentId,
  ...revision
}: StoredRevision): RevisionDetails {
  return revision;
}
