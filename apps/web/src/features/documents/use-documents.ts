import type { DocumentSummary, NewDocument } from '@resume-builder/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { documentsApi } from './documents-api.ts';

export const documentsQueryKey = ['documents'] as const;

/** The dashboard list, most recently changed first. */
export function useDocuments() {
  return useQuery({ queryKey: documentsQueryKey, queryFn: documentsApi.list });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => documentsApi.delete(id),
    onSuccess: (_result, id) => {
      queryClient.setQueryData<DocumentSummary[]>(documentsQueryKey, (documents) =>
        documents?.filter((document) => document.id !== id),
      );
    },
  });
}

export function useCreateDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (document: NewDocument) => documentsApi.create(document),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: documentsQueryKey }),
  });
}

/** Copies a CV as a starting point for another application. */
export function useDuplicateDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => documentsApi.duplicate(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: documentsQueryKey }),
  });
}
