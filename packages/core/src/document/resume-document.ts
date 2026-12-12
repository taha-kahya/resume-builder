import { z } from 'zod';

import { documentContentSchema, type DocumentContent } from '../model/document-content.ts';
import { documentTitleSchema } from '../model/document.ts';
import { documentIdSchema, type DocumentId } from '../model/ids.ts';
import {
  captureMemento,
  mementoStateOf,
  type DocumentMemento,
  type MementoMetadata,
} from './document-memento.ts';

const documentRecordSchema = z.object({
  id: documentIdSchema,
  title: documentTitleSchema,
  content: documentContentSchema,
});

/** A document as it is stored and sent over HTTP. */
export type DocumentRecord = z.infer<typeof documentRecordSchema>;

/**
 * A CV document: identity, title and content. Immutable: every change returns
 * a new instance. The originator of mementos (docs/design-patterns/memento.md):
 * the only code that can put its content into one and take it back out.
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

  /** Saves the current content: everything a revision restores, but not the title. */
  createMemento(metadata: MementoMetadata): DocumentMemento {
    return captureMemento(this.content, metadata);
  }

  /** This document with the content saved in `memento`. */
  restore(memento: DocumentMemento): ResumeDocument {
    return this.withContent(mementoStateOf(memento));
  }

  rename(title: string): ResumeDocument {
    return new ResumeDocument(this.id, documentTitleSchema.parse(title), this.content);
  }
}
