import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';

import { ApiError } from '../../shared/api/index.ts';
import { ButtonLink, EmptyState, PageTitle } from '../../shared/ui/index.ts';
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
      <main className="p-10 text-ink-muted">
        <PageTitle title="Opening your CV" />
        Opening your CV…
      </main>
    );
  }
  if (document.isError) {
    const missing = document.error instanceof ApiError && document.error.status === 404;
    const title = missing ? 'CV not found' : "Couldn't open this CV";
    return (
      <main>
        <PageTitle title={title} />
        <EmptyState
          level={1}
          title={title}
          description={
            missing ? 'It may have been deleted.' : 'Check your connection and reload the page.'
          }
          action={<ButtonLink to="/documents">Back to your CVs</ButtonLink>}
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
