import { Plus } from 'lucide-react';

import { ButtonLink, EmptyState, PageHeader } from '../../shared/ui/index.ts';
import { DocumentCard } from './DocumentCard.tsx';
import { useDeleteDocument, useDocuments, useDuplicateDocument } from './use-documents.ts';

/** The dashboard: every CV of the user. */
export function DocumentsPage() {
  const documents = useDocuments();
  const deleteDocument = useDeleteDocument();
  const duplicateDocument = useDuplicateDocument();

  return (
    <>
      <PageHeader
        title="Your CVs"
        actions={
          <ButtonLink to="/documents/new" variant="primary">
            <Plus size={16} strokeWidth={1.5} aria-hidden />
            New CV
          </ButtonLink>
        }
      />
      {duplicateDocument.isError && (
        <p role="alert" className="mb-6 text-danger">
          Couldn't duplicate the CV. Try again.
        </p>
      )}
      {documents.isPending && <p className="text-ink-muted">Loading your CVs…</p>}
      {documents.isError && (
        <EmptyState
          title="Couldn't load your CVs"
          description="Check your connection and reload the page."
        />
      )}
      {documents.data?.length === 0 && (
        <EmptyState
          title="No CVs yet"
          description="Fill in your profile first; every CV you create starts from it."
        />
      )}
      {documents.data && documents.data.length > 0 && (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-x-8 gap-y-10">
          {documents.data.map((document) => (
            <DocumentCard
              key={document.id}
              document={document}
              duplicating={duplicateDocument.isPending}
              onDuplicate={() => {
                duplicateDocument.mutate(document.id);
              }}
              onDelete={() => {
                deleteDocument.mutate(document.id);
              }}
            />
          ))}
        </ul>
      )}
    </>
  );
}
