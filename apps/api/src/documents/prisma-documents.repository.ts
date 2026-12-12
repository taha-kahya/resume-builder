import { Injectable } from '@nestjs/common';
import {
  applicationContextSchema,
  documentContentSchema,
  documentIdSchema,
  layoutIdSchema,
  type DocumentDetails,
  type DocumentSummary,
  type SaveDocument,
} from '@resume-builder/core';
import { z } from 'zod';

import type { Document as DocumentRow } from '../generated/prisma/client.ts';
import { Prisma } from '../generated/prisma/client.ts';
import { PrismaService } from '../prisma/prisma.service.ts';
import { DocumentsRepository, type DocumentDraft } from './documents.repository.ts';
import { StaleWriteError } from './stale-write.error.ts';

/** Prisma's error code for "record to update or delete not found". */
const RECORD_NOT_FOUND = 'P2025';

/** The parts of the stored content that the dashboard shows. */
const summaryContentSchema = z.object({
  application: applicationContextSchema.pick({ company: true, role: true }),
  layout: z.object({ id: layoutIdSchema }),
});

@Injectable()
export class PrismaDocumentsRepository extends DocumentsRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async list(userId: string): Promise<DocumentSummary[]> {
    const rows = await this.prisma.document.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: { id: true, title: true, content: true, updatedAt: true },
    });
    return rows.map(({ id, title, content, updatedAt }) => {
      const { application, layout } = summaryContentSchema.parse(content);
      return {
        id: documentIdSchema.parse(id),
        title,
        application,
        layout: layout.id,
        updatedAt: updatedAt.toISOString(),
      };
    });
  }

  async find(userId: string, documentId: string): Promise<DocumentDetails | null> {
    const row = await this.prisma.document.findFirst({ where: { id: documentId, userId } });
    return row === null ? null : toDetails(row);
  }

  async exists(userId: string, documentId: string): Promise<boolean> {
    return (await this.prisma.document.count({ where: { id: documentId, userId } })) > 0;
  }

  async create(userId: string, { title, content }: DocumentDraft): Promise<DocumentDetails> {
    const row = await this.prisma.document.create({ data: { userId, title, content } });
    return toDetails(row);
  }

  async save(
    userId: string,
    documentId: string,
    { title, content, version }: SaveDocument,
  ): Promise<DocumentDetails | null> {
    try {
      // Matching on the version makes check-and-write a single atomic statement.
      const row = await this.prisma.document.update({
        where: { id: documentId, userId, version },
        data: { title, content, version: { increment: 1 } },
      });
      return toDetails(row);
    } catch (error) {
      if (!isRecordNotFound(error)) {
        throw error;
      }
      if (!(await this.exists(userId, documentId))) {
        return null;
      }
      throw new StaleWriteError();
    }
  }

  async delete(userId: string, documentId: string): Promise<boolean> {
    const { count } = await this.prisma.document.deleteMany({ where: { id: documentId, userId } });
    return count > 0;
  }
}

function toDetails({
  id,
  title,
  content,
  version,
  createdAt,
  updatedAt,
}: DocumentRow): DocumentDetails {
  return {
    id: documentIdSchema.parse(id),
    title,
    // Stored JSON is validated on the way out, so a bad row can't reach the client.
    content: documentContentSchema.parse(content),
    version,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
  };
}

function isRecordNotFound(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === RECORD_NOT_FOUND;
}
