import { Plus } from 'lucide-react';

import { ButtonLink, EmptyState, PageHeader, QueryState } from '../../shared/ui/index.ts';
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
      <QueryState
        query={documents}
        loadingLabel="Loading your CVs…"
        errorTitle="Couldn't load your CVs"
      >
        {(list) =>
          list.length === 0 ? (
            <EmptyState
              title="No CVs yet"
              description="Every CV starts from your profile. Fill it in, then create a CV with New CV."
              action={<ButtonLink to="/profile">Go to your profile</ButtonLink>}
            />
          ) : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-x-8 gap-y-10">
              {list.map((document) => (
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
          )
        }
      </QueryState>
    </>
  );
}
