import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';

import { ApiError } from '../../shared/api/index.ts';
import { ButtonLink, EmptyState } from '../../shared/ui/index.ts';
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
    return <p className="p-10 text-ink-muted">Opening your CV…</p>;
  }
  if (document.isError) {
    const missing = document.error instanceof ApiError && document.error.status === 404;
    return (
      <EmptyState
        title={missing ? 'CV not found' : "Couldn't open this CV"}
        description={
          missing ? 'It may have been deleted.' : 'Check your connection and reload the page.'
        }
        action={<ButtonLink to="/documents">Back to your CVs</ButtonLink>}
      />
    );
  }
  return (
    <EditorProvider key={document.data.id} initial={document.data}>
      <EditorLayout />
    </EditorProvider>
  );
}
