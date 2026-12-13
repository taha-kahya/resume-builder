import { formatRelativeTime } from '../../../shared/lib/format-relative-time.ts';
import { Button } from '../../../shared/ui/index.ts';
import { revisionName } from './revision-name.ts';
import type { PreviewedRevision } from './revision-preview.ts';

export interface RevisionPreviewNoticeProps {
  previewed: PreviewedRevision;
  onClose: () => void;
}

/** Says, on the desk, that the sheet shows a saved version rather than the current CV. */
export function RevisionPreviewNotice({ previewed, onClose }: RevisionPreviewNoticeProps) {
  const { revision } = previewed;
  return (
    <div
      role="status"
      className="mx-auto mt-4 flex w-fit items-center gap-3 rounded-card border border-accent bg-accent-soft px-4 py-2 text-sm"
    >
      <span>
        Showing “{revisionName(revision)}”, saved {formatRelativeTime(revision.createdAt)}.
      </span>
      <Button variant="ghost" onClick={onClose}>
        Back to current
      </Button>
    </div>
  );
}
