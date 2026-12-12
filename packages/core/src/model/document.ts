import { z } from 'zod';

import {
  applicationContextSchema,
  documentContentSchema,
  layoutIdSchema,
  type ApplicationContext,
  type DocumentContent,
  type LayoutId,
} from './document-content.ts';
import { profileEntryIdSchema, type DocumentId } from './ids.ts';
import { shortTextSchema } from './text.ts';
import { versionSchema } from './version.ts';

/*
 * Documents as the API sends and receives them.
 * See docs/architecture/backend.md#documents.
 */

export const documentTitleSchema = shortTextSchema.trim().min(1, 'must not be empty');

/** POST /documents: what the new-CV wizard collects. */
export const newDocumentSchema = z.object({
  title: documentTitleSchema,
  layout: layoutIdSchema.default('single-column'),
  /** Profile entries to copy into the document; may be empty. */
  profileEntryIds: z.array(profileEntryIdSchema).max(200).default([]),
  application: applicationContextSchema.default({ company: '', role: '', notes: '' }),
});
export type NewDocument = z.input<typeof newDocumentSchema>;
export type NewDocumentRequest = z.output<typeof newDocumentSchema>;

/** PUT /documents/:id: the whole document, plus the version the client last saw. */
export const saveDocumentSchema = z.object({
  title: documentTitleSchema,
  content: documentContentSchema,
  version: versionSchema,
});
export type SaveDocument = z.infer<typeof saveDocumentSchema>;

/** A stored document. `version` increases on every save (optimistic locking). */
export interface DocumentDetails {
  id: DocumentId;
  title: string;
  content: DocumentContent;
  version: number;
  createdAt: string;
  updatedAt: string;
}

/** One row of the dashboard. */
export interface DocumentSummary {
  id: DocumentId;
  title: string;
  application: Pick<ApplicationContext, 'company' | 'role'>;
  layout: LayoutId;
  updatedAt: string;
}
