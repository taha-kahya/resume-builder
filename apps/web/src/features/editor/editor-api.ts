import type { DocumentDetails, SaveDocument } from '@resume-builder/core';

import { api } from '../../shared/api/index.ts';

export const editorApi = {
  get: (id: string) => api.get<DocumentDetails>(`/documents/${id}`),
  save: (id: string, save: SaveDocument) => api.put<DocumentDetails>(`/documents/${id}`, save),
};

export const documentQueryKey = (id: string) => ['documents', id] as const;
