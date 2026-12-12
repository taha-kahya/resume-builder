import { z } from 'zod';

import { documentContentSchema, type DocumentContent } from '../model/document-content.ts';
import { documentIdSchema, type DocumentId } from '../model/ids.ts';
import { shortTextSchema } from '../model/text.ts';

export const documentTitleSchema = shortTextSchema.trim().min(1, 'must not be empty');

const documentRecordSchema = z.object({
  id: documentIdSchema,
  title: documentTitleSchema,
  content: documentContentSchema,
});

/** A document as it is stored and sent over HTTP. */
export type DocumentRecord = z.infer<typeof documentRecordSchema>;

/**
 * A CV document: identity, title and content. Immutable: every change returns
 * a new instance. Later the originator of mementos and a prototype for cloning.
 */
export class ResumeDocument {
  private constructor(
    readonly id: DocumentId,
    readonly title: string,
    readonly content: DocumentContent,
  ) {}

  /** Builds a document from untrusted data (a database row, a request), validating it. */
  static fromRecord(record: unknown): ResumeDocument {
    const { id, title, content } = documentRecordSchema.parse(record);
    return new ResumeDocument(id, title, content);
  }

  toRecord(): DocumentRecord {
    return { id: this.id, title: this.title, content: this.content };
  }

  withContent(content: DocumentContent): ResumeDocument {
    return new ResumeDocument(this.id, this.title, content);
  }

  rename(title: string): ResumeDocument {
    return new ResumeDocument(this.id, documentTitleSchema.parse(title), this.content);
  }
}
