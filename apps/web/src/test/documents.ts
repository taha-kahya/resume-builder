import { documentIdSchema, type DocumentContent, type DocumentDetails } from '@resume-builder/core';
import { aDocumentContent } from '@resume-builder/core/testing';

/** A stored document as GET /documents/:id returns it. */
export function aDocumentDetails(
  overrides: Partial<Omit<DocumentDetails, 'id'>> & { id?: string; content?: DocumentContent } = {},
): DocumentDetails {
  const { id = 'doc-1', ...rest } = overrides;
  return {
    title: 'Backend CV',
    content: aDocumentContent(),
    version: 1,
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...rest,
    id: documentIdSchema.parse(id),
  };
}
