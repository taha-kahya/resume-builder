import { Copy } from 'lucide-react';
import { useNavigate } from 'react-router';

import { IconButton } from '../../shared/ui/index.ts';
import { useDuplicateDocument } from '../documents/index.ts';
import type { SaveStatus } from './save/use-autosave.ts';
import { useEditor } from './state/editor-context.ts';

/**
 * Copies the CV and opens the copy. The server copies what is saved, so the
 * button waits until every change is.
 */
export function DuplicateButton({ saveStatus }: { saveStatus: SaveStatus }) {
  const { documentId } = useEditor();
  const duplicate = useDuplicateDocument();
  const navigate = useNavigate();
  const saved = saveStatus === 'saved';

  return (
    <div className="flex items-center gap-2">
      {duplicate.isError && (
        <span role="alert" className="text-xs text-danger">
          Couldn't duplicate.
        </span>
      )}
      <IconButton
        label={saved ? 'Duplicate CV' : 'Duplicate CV (after saving)'}
        disabled={!saved || duplicate.isPending}
        onClick={() => {
          duplicate.mutate(documentId, {
            onSuccess: (copy) => {
              void navigate(`/documents/${copy.id}`);
            },
          });
        }}
      >
        <Copy size={16} strokeWidth={1.5} aria-hidden />
      </IconButton>
    </div>
  );
}
