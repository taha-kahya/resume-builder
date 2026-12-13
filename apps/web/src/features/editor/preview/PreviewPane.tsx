import type { DocumentContent } from '@resume-builder/core';
import { useState, type ReactNode } from 'react';

import { LoadingState, Sheet } from '../../../shared/ui/index.ts';
import { PageCanvas } from './PageCanvas.tsx';
import { PreviewToolbar } from './PreviewToolbar.tsx';
import { usePdfPages } from './use-pdf-pages.ts';
import { usePreviewPdf } from './use-preview-pdf.ts';
import { A4_WIDTH_PX, DEFAULT_ZOOM_INDEX, ZOOM_LEVELS } from './zoom.ts';

export interface PreviewPaneProps {
  /** What to show: the document being edited, or a saved version of it. */
  content: DocumentContent;
  /** Shown above the sheet, e.g. which saved version it is. */
  notice?: ReactNode;
}

/** The desk: the CV exactly as it will print, updated as the user types. */
export function PreviewPane({ content, notice }: PreviewPaneProps) {
  const { pdf, updating, failed } = usePreviewPdf(content);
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
      {notice}
      <div className="mt-6 flex flex-col items-center gap-6">
        {pages === undefined ? (
          // Same size as the page that will replace it, so nothing jumps.
          <Sheet className="flex items-center justify-center" style={{ width: A4_WIDTH_PX * zoom }}>
            {failed ? (
              <p role="alert" className="max-w-64 text-center text-danger">
                Couldn't show the preview. It tries again when you next edit the CV.
              </p>
            ) : (
              <LoadingState label="Preparing preview…" />
            )}
          </Sheet>
        ) : (
          Array.from({ length: pages.count }, (_, index) => (
            <PageCanvas key={index} pages={pages} index={index} zoom={zoom} />
          ))
        )}
      </div>
    </section>
  );
}
