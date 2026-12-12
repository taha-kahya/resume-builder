import { useState } from 'react';

import { Sheet } from '../../../shared/ui/index.ts';
import { useEditor } from '../state/editor-context.ts';
import { PageCanvas } from './PageCanvas.tsx';
import { PreviewToolbar } from './PreviewToolbar.tsx';
import { usePdfPages } from './use-pdf-pages.ts';
import { usePreviewPdf } from './use-preview-pdf.ts';
import { A4_WIDTH_PX, DEFAULT_ZOOM_INDEX, ZOOM_LEVELS } from './zoom.ts';

/** The desk: the CV exactly as it will print, updated as the user types. */
export function PreviewPane() {
  const { document } = useEditor();
  const { pdf, updating, failed } = usePreviewPdf(document);
  const pages = usePdfPages(pdf);
  const [zoomIndex, setZoomIndex] = useState(DEFAULT_ZOOM_INDEX);
  const zoom = ZOOM_LEVELS[zoomIndex] ?? 1;

  return (
    <section aria-label="Preview" className="overflow-y-auto bg-desk px-10 pb-10 pt-4">
      <PreviewToolbar
        zoomIndex={zoomIndex}
        onZoomChange={setZoomIndex}
        pageCount={pages?.count}
        updating={updating}
        failed={failed}
      />
      <div className="mt-6 flex flex-col items-center gap-6">
        {pages === undefined ? (
          // Same size as the page that will replace it, so nothing jumps.
          <Sheet aria-label="Preparing preview" style={{ width: A4_WIDTH_PX * zoom }} />
        ) : (
          Array.from({ length: pages.count }, (_, index) => (
            <PageCanvas key={index} pages={pages} index={index} zoom={zoom} />
          ))
        )}
      </div>
    </section>
  );
}
