import type { DocumentSummary } from '@resume-builder/core';

import { api } from '../../shared/api/index.ts';

export const documentsApi = {
  list: () => api.get<DocumentSummary[]>('/documents'),
  delete: (id: string) => api.delete(`/documents/${id}`),
};
