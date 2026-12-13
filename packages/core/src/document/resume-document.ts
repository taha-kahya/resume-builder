import { z } from 'zod';

import { documentContentSchema, type DocumentContent } from '../model/document-content.ts';
import { documentTitleSchema } from '../model/document.ts';
import { documentIdSchema, type DocumentId } from '../model/ids.ts';
import { truncateText } from '../model/text.ts';
import type { IdGenerator } from '../shared/id-generator.ts';
import {
  captureMemento,
  mementoStateOf,
  type DocumentMemento,
  type MementoMetadata,
} from './document-memento.ts';
import type { Prototype } from './prototype.ts';
import { withNewIds } from './with-new-ids.ts';

const documentRecordSchema = z.object({
  id: documentIdSchema,
  title: documentTitleSchema,
  content: documentContentSchema,
});

/** A document as it is stored and sent over HTTP. */
export type DocumentRecord = z.infer<typeof documentRecordSchema>;

/**
 * A CV document: identity, title and content. Immutable: every change returns
 * a new instance.
 * - The originator of mementos (docs/design-patterns/memento.md): the only code
 *   that can put its content into one and take it back out.
 * - A prototype (docs/design-patterns/prototype.md): `clone` makes an
 *   independent copy with a new identity. `newId` creates its ids.
 */
export class ResumeDocument implements Prototype<ResumeDocument> {
  readonly id: DocumentId;
  readonly title: string;
  readonly content: DocumentContent;

  private constructor(
    { id, title, content }: DocumentRecord,
    private readonly newId: IdGenerator,
  ) {
    this.id = id;
    this.title = title;
    this.content = content;
  }

  /** Builds a document from untrusted data (a database row, a request), validating it. */
  static fromRecord(record: unknown, newId: IdGenerator): ResumeDocument {
    return new ResumeDocument(documentRecordSchema.parse(record), newId);
  }

  toRecord(): DocumentRecord {
    return { id: this.id, title: this.title, content: this.content };
  }

  withContent(content: DocumentContent): ResumeDocument {
    return this.with({ content });
  }

  rename(title: string): ResumeDocument {
    return this.with({ title: documentTitleSchema.parse(title) });
  }

  /** Saves the current content: everything a revision restores, but not the title. */
  createMemento(metadata: MementoMetadata): DocumentMemento {
    return captureMemento(this.content, metadata);
  }

  /** This document with the content saved in `memento`. */
  restore(memento: DocumentMemento): ResumeDocument {
    return this.withContent(mementoStateOf(memento));
  }

  /**
   * A copy to tailor for another application: the same content, layout, theme,
   * application context and profile links, deep-copied so that editing one
   * never changes the other; new ids for the document, its sections and
   * entries; and the title "Copy of …". History is not part of a document, so
   * the copy has none.
   */
  clone(): ResumeDocument {
    // Parsing returns a deep copy of the content.
    const content = withNewIds(documentContentSchema.parse(this.content), this.newId);
    return new ResumeDocument(
      {
        id: documentIdSchema.parse(this.newId()),
        title: truncateText(`Copy of ${this.title}`),
        content,
      },
      this.newId,
    );
  }

  private with(changes: Partial<DocumentRecord>): ResumeDocument {
    return new ResumeDocument({ ...this.toRecord(), ...changes }, this.newId);
  }
}
