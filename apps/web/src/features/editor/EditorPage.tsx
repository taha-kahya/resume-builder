import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';

import { ApiError } from '../../shared/api/index.ts';
import {
  ButtonLink,
  EmptyState,
  ErrorState,
  LoadingState,
  PageTitle,
} from '../../shared/ui/index.ts';
import { documentQueryKey, editorApi } from './editor-api.ts';
import { EditorLayout } from './EditorLayout.tsx';
import { EditorProvider } from './state/EditorProvider.tsx';

/** /documents/:id: loads the document, then edits it locally until saved. */
export function EditorPage() {
  const { id = '' } = useParams();
  const document = useQuery({
    queryKey: documentQueryKey(id),
    queryFn: () => editorApi.get(id),
    // The editor owns the content once loaded; refetching would discard edits.
    staleTime: Infinity,
  });

  if (document.isPending) {
    return (
      <main>
        <PageTitle title="Opening your CV" />
        <LoadingState label="Opening your CV…" className="h-screen" />
      </main>
    );
  }
  if (document.isError) {
    return (
      <main>
        <LoadError
          error={document.error}
          onRetry={() => {
            void document.refetch();
          }}
        />
      </main>
    );
  }
  return (
    <EditorProvider key={document.data.id} initial={document.data}>
      <EditorLayout />
    </EditorProvider>
  );
}

/** A CV that doesn't exist can only be left; any other failure can be retried. */
function LoadError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  if (error instanceof ApiError && error.status === 404) {
    return (
      <>
        <PageTitle title="CV not found" />
        <EmptyState
          level={1}
          title="CV not found"
          description="It may have been deleted."
          action={<ButtonLink to="/documents">Back to your CVs</ButtonLink>}
        />
      </>
    );
  }
  return (
    <>
      <PageTitle title="Couldn't open this CV" />
      <ErrorState level={1} title="Couldn't open this CV" onRetry={onRetry} />
    </>
  );
}
