import { z } from 'zod';

import { documentContentSchema, type DocumentContent } from '../model/document-content.ts';
import { shortTextSchema } from '../model/text.ts';
import { deepFreeze } from '../shared/deep-freeze.ts';

/** A version the user saved, or one saved automatically before a risky operation. */
export const REVISION_KINDS = ['MANUAL', 'AUTO'] as const;
export type RevisionKind = (typeof REVISION_KINDS)[number];

export const revisionLabelSchema = shortTextSchema.trim().min(1, 'must not be empty');

/** A memento in storage: its metadata and the snapshot, as JSON. */
export const mementoRecordSchema = z.object({
  kind: z.enum(REVISION_KINDS),
  label: revisionLabelSchema.nullable(),
  createdAt: z.iso.datetime(),
  snapshot: documentContentSchema,
});
export type MementoRecord = z.infer<typeof mementoRecordSchema>;

export interface MementoMetadata {
  readonly kind: RevisionKind;
  /** "Sent to Spotify"; null for most automatic ones. */
  readonly label: string | null;
  readonly createdAt: Date;
}

/* Set once, by the class's static block: the only ways to create a memento and read its state. */
let create: (state: DocumentContent, metadata: MementoMetadata) => DocumentMemento;
let readState: (memento: DocumentMemento) => DocumentContent;

/**
 * A saved state of a document (the Memento pattern). Its metadata is public;
 * its state is kept in a private field. Only the originator, ResumeDocument,
 * creates mementos and reads their state, through `captureMemento` and
 * `mementoStateOf`, which core does not export. The state is copied and
 * frozen, so later edits can't change it.
 * See docs/design-patterns/memento.md.
 */
export class DocumentMemento implements MementoMetadata {
  readonly kind: RevisionKind;
  readonly label: string | null;
  readonly createdAt: Date;
  readonly #state: DocumentContent;

  static {
    create = (state, metadata) => new DocumentMemento(state, metadata);
    readState = (memento) => memento.#state;
  }

  private constructor(state: DocumentContent, { kind, label, createdAt }: MementoMetadata) {
    this.kind = kind;
    this.label = label;
    this.createdAt = createdAt;
    // Parsing validates the state and returns a deep copy, which is then frozen.
    this.#state = deepFreeze(documentContentSchema.parse(state));
  }

  /** Rebuilds a memento from storage, validating it. */
  static deserialize(record: unknown): DocumentMemento {
    const { kind, label, createdAt, snapshot } = mementoRecordSchema.parse(record);
    return new DocumentMemento(snapshot, { kind, label, createdAt: new Date(createdAt) });
  }

  serialize(): MementoRecord {
    return {
      kind: this.kind,
      label: this.label,
      createdAt: this.createdAt.toISOString(),
      snapshot: this.#state,
    };
  }
}

/** A memento of a state. Internal to core: only the originator calls it. */
export function captureMemento(state: DocumentContent, metadata: MementoMetadata): DocumentMemento {
  return create(state, metadata);
}

/** The state inside a memento. Internal to core: only the originator calls it. */
export function mementoStateOf(memento: DocumentMemento): DocumentContent {
  return readState(memento);
}
