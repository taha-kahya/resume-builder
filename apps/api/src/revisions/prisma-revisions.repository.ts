import { Injectable } from '@nestjs/common';
import {
  documentContentSchema,
  revisionIdSchema,
  type NewRevisionRequest,
  type RevisionDetails,
  type RevisionKind,
  type RevisionSummary,
} from '@resume-builder/core';

import type { Revision as RevisionRow } from '../generated/prisma/client.ts';
import { PrismaService } from '../prisma/prisma.service.ts';
import { RevisionsRepository } from './revisions.repository.ts';

/** The columns of a summary: never the snapshot, which the list doesn't need. */
const SUMMARY_COLUMNS = { id: true, kind: true, label: true, createdAt: true } as const;
const NEWEST_FIRST = [{ createdAt: 'desc' }, { id: 'desc' }] as const;

@Injectable()
export class PrismaRevisionsRepository extends RevisionsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async list(documentId: string): Promise<RevisionSummary[]> {
    const rows = await this.prisma.revision.findMany({
      where: { documentId },
      orderBy: [...NEWEST_FIRST],
      select: SUMMARY_COLUMNS,
    });
    return rows.map(toSummary);
  }

  async find(documentId: string, revisionId: string): Promise<RevisionDetails | null> {
    const row = await this.prisma.revision.findFirst({ where: { id: revisionId, documentId } });
    return row === null ? null : toDetails(row);
  }

  async create(
    documentId: string,
    { kind, label, snapshot }: NewRevisionRequest,
  ): Promise<RevisionSummary> {
    const row = await this.prisma.revision.create({
      data: { documentId, kind, label, snapshot },
      select: SUMMARY_COLUMNS,
    });
    return toSummary(row);
  }

  async delete(documentId: string, revisionId: string): Promise<boolean> {
    const { count } = await this.prisma.revision.deleteMany({
      where: { id: revisionId, documentId },
    });
    return count > 0;
  }

  async deleteOldest(documentId: string, kind: RevisionKind, keep: number): Promise<void> {
    const older = await this.prisma.revision.findMany({
      where: { documentId, kind },
      orderBy: [...NEWEST_FIRST],
      skip: keep,
      select: { id: true },
    });
    if (older.length > 0) {
      await this.prisma.revision.deleteMany({ where: { id: { in: older.map(({ id }) => id) } } });
    }
  }
}

function toSummary({
  id,
  kind,
  label,
  createdAt,
}: Omit<RevisionRow, 'documentId' | 'snapshot'>): RevisionSummary {
  return { id: revisionIdSchema.parse(id), kind, label, createdAt: createdAt.toISOString() };
}

function toDetails(row: RevisionRow): RevisionDetails {
  // Stored JSON is validated on the way out, so a bad row can't reach the client.
  return { ...toSummary(row), snapshot: documentContentSchema.parse(row.snapshot) };
}
