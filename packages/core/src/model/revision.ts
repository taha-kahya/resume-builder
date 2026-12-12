import { z } from 'zod';

import { documentContentSchema, type DocumentContent } from './document-content.ts';
import type { RevisionId } from './ids.ts';
import { shortTextSchema } from './text.ts';

/*
 * Revisions: saved versions of a document, as the API stores and sends them.
 * Each holds a DocumentMemento's record (docs/design-patterns/memento.md).
 */

/** A version the user saved, or one saved automatically before a risky operation. */
export const REVISION_KINDS = ['MANUAL', 'AUTO'] as const;
export type RevisionKind = (typeof REVISION_KINDS)[number];

/** Only the newest automatic revisions of a document are kept; manual ones stay until deleted. */
export const MAX_AUTOMATIC_REVISIONS = 20;

export const revisionLabelSchema = shortTextSchema.trim().min(1, 'must not be empty');

/** POST /documents/:id/revisions. The server sets the time. */
export const newRevisionSchema = z.object({
  kind: z.enum(REVISION_KINDS),
  label: revisionLabelSchema.nullable().default(null),
  snapshot: documentContentSchema,
});
export type NewRevision = z.input<typeof newRevisionSchema>;
export type NewRevisionRequest = z.output<typeof newRevisionSchema>;

/** One row of the history panel. */
export interface RevisionSummary {
  id: RevisionId;
  kind: RevisionKind;
  label: string | null;
  createdAt: string;
}

/** A revision with its snapshot: a memento record plus its id. */
export interface RevisionDetails extends RevisionSummary {
  snapshot: DocumentContent;
}
