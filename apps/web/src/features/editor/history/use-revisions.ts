import {
  DocumentMemento,
  ResumeDocument,
  type MementoMetadata,
  type RevisionSummary,
} from '@resume-builder/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useEditor, type EditorContextValue } from '../state/editor-context.ts';
import { revisionQueryKey, revisionsApi, revisionsQueryKey } from './revisions-api.ts';

/*
 * The history panel is the web's caretaker of the Memento pattern
 * (docs/design-patterns/memento.md): it asks the originator, ResumeDocument,
 * for mementos, stores and fetches them through the API, and hands them back
 * to the originator, without ever looking inside.
 */

/** The open document as the originator. */
export function originatorOf({ documentId, title, document }: EditorContextValue): ResumeDocument {
  return ResumeDocument.fromRecord({ id: documentId, title, content: document }, () =>
    crypto.randomUUID(),
  );
}

/** The open document's revisions, newest first. */
export function useRevisions() {
  const { documentId } = useEditor();
  return useQuery({
    queryKey: revisionsQueryKey(documentId),
    queryFn: () => revisionsApi.list(documentId),
  });
}

/** Saves the document as it is now: the originator creates a memento, the API keeps its record. */
export function useSaveRevision() {
  const editor = useEditor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (metadata: Omit<MementoMetadata, 'createdAt'>): Promise<RevisionSummary> => {
      const memento = originatorOf(editor).createMemento({ ...metadata, createdAt: new Date() });
      // The server sets the time a revision was saved.
      const { createdAt: _createdAt, ...record } = memento.serialize();
      return revisionsApi.create(editor.documentId, record);
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: revisionsQueryKey(editor.documentId) }),
  });
}

export function useDeleteRevision() {
  const { documentId } = useEditor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (revisionId: string) => revisionsApi.delete(documentId, revisionId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: revisionsQueryKey(documentId) }),
  });
}

/** Loads a revision as a memento; a revision never changes, so it is fetched once. */
export function useLoadMemento(): (revisionId: string) => Promise<DocumentMemento> {
  const { documentId } = useEditor();
  const queryClient = useQueryClient();
  return async (revisionId) => {
    const record = await queryClient.query({
      queryKey: revisionQueryKey(documentId, revisionId),
      queryFn: () => revisionsApi.get(documentId, revisionId),
      staleTime: Infinity,
    });
    return DocumentMemento.deserialize(record);
  };
}
