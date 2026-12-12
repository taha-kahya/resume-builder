import { useEffect, useRef } from 'react';

import type { PdfPages } from '../../rendering/rendering-services.ts';

interface PageCanvasProps {
  pages: PdfPages;
  index: number;
  zoom: number;
}

/** One page of the preview, drawn again when the PDF or the zoom changes. */
export function PageCanvas({ pages, index, zoom }: PageCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (canvas.current === null) {
      return;
    }
    const drawing = new AbortController();
    pages.draw(canvas.current, { index, zoom, signal: drawing.signal }).catch(() => {
      // The PDF was replaced while drawing; the newer one draws over this page.
    });
    return () => {
      drawing.abort();
    };
  }, [pages, index, zoom]);

  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={`Page ${String(index + 1)} of ${String(pages.count)}`}
      className="bg-paper shadow-sheet"
    />
  );
}
