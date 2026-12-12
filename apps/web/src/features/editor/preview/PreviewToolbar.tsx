import { Minus, Plus } from 'lucide-react';

import { IconButton } from '../../../shared/ui/index.ts';
import { formatZoom, ZOOM_LEVELS } from './zoom.ts';

interface PreviewToolbarProps {
  zoomIndex: number;
  onZoomChange: (index: number) => void;
  pageCount: number | undefined;
  updating: boolean;
  failed: boolean;
}

/** Zoom, page count and render status, floating above the desk. */
export function PreviewToolbar({
  zoomIndex,
  onZoomChange,
  pageCount,
  updating,
  failed,
}: PreviewToolbarProps) {
  const zoom = ZOOM_LEVELS[zoomIndex] ?? 1;
  return (
    <div className="sticky top-0 z-10 mx-auto flex w-fit items-center gap-3 rounded-card bg-paper/90 px-2 py-1 text-xs text-ink-muted shadow-float backdrop-blur">
      <div className="flex items-center">
        <IconButton
          label="Zoom out"
          disabled={zoomIndex === 0}
          onClick={() => {
            onZoomChange(zoomIndex - 1);
          }}
        >
          <Minus size={14} strokeWidth={1.5} aria-hidden />
        </IconButton>
        <span aria-label="Zoom" className="w-10 text-center tabular-nums">
          {formatZoom(zoom)}
        </span>
        <IconButton
          label="Zoom in"
          disabled={zoomIndex === ZOOM_LEVELS.length - 1}
          onClick={() => {
            onZoomChange(zoomIndex + 1);
          }}
        >
          <Plus size={14} strokeWidth={1.5} aria-hidden />
        </IconButton>
      </div>
      {pageCount !== undefined && (
        <span>{pageCount === 1 ? '1 page' : `${String(pageCount)} pages`}</span>
      )}
      <span role="status" aria-label="Preview status" className="min-w-16">
        {failed ? (
          <span className="text-danger">Preview not updated</span>
        ) : updating ? (
          'Updating…'
        ) : (
          ''
        )}
      </span>
    </div>
  );
}
