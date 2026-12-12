import type { DocumentDetails, DocumentSummary, NewDocument } from '@resume-builder/core';

import { api } from '../../shared/api/index.ts';

export const documentsApi = {
  list: () => api.get<DocumentSummary[]>('/documents'),
  create: (document: NewDocument) => api.post<DocumentDetails>('/documents', document),
  delete: (id: string) => api.delete(`/documents/${id}`),
};
