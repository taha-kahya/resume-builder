import type { NewRevision, RevisionDetails, RevisionSummary } from '@resume-builder/core';

import { api } from '../../../shared/api/index.ts';
import { documentQueryKey } from '../editor-api.ts';

const revisionsPath = (documentId: string) => `/documents/${documentId}/revisions`;

export const revisionsApi = {
  list: (documentId: string) => api.get<RevisionSummary[]>(revisionsPath(documentId)),
  get: (documentId: string, revisionId: string) =>
    api.get<RevisionDetails>(`${revisionsPath(documentId)}/${revisionId}`),
  create: (documentId: string, revision: NewRevision) =>
    api.post<RevisionSummary>(revisionsPath(documentId), revision),
  delete: (documentId: string, revisionId: string) =>
    api.delete(`${revisionsPath(documentId)}/${revisionId}`),
};

export const revisionsQueryKey = (documentId: string) =>
  [...documentQueryKey(documentId), 'revisions'] as const;

export const revisionQueryKey = (documentId: string, revisionId: string) =>
  [...revisionsQueryKey(documentId), revisionId] as const;
