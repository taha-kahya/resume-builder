import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
// Vite turns a `?url` import into the bundled file's URL; the plugin reads the file itself.
// eslint-disable-next-line import-x/default
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

import type { PdfPages } from '../rendering-services.ts';

GlobalWorkerOptions.workerSrc = workerUrl;

/** CSS pixels per PDF point: 96 per inch on screen, 72 per inch in PDF. */
const PX_PER_POINT = 96 / 72;

/** Opens a PDF with pdf.js (the only code that uses it) and draws its pages on canvases. */
export async function openPdf(pdf: Blob): Promise<PdfPages> {
  const loading = getDocument({ data: new Uint8Array(await pdf.arrayBuffer()) });
  const document = await loading.promise;

  return {
    count: document.numPages,
    async draw(canvas, { index, zoom, signal }) {
      const page = await document.getPage(index + 1);
      const pixelRatio = window.devicePixelRatio;
      const viewport = page.getViewport({ scale: zoom * PX_PER_POINT * pixelRatio });
      // Drawn off-screen first, so the visible page never flashes blank.
      const buffer = window.document.createElement('canvas');
      buffer.width = Math.ceil(viewport.width);
      buffer.height = Math.ceil(viewport.height);
      await page.render({ canvas: buffer, viewport }).promise;
      if (signal.aborted) {
        return;
      }
      canvas.width = buffer.width;
      canvas.height = buffer.height;
      canvas.style.width = `${String(viewport.width / pixelRatio)}px`;
      canvas.style.height = `${String(viewport.height / pixelRatio)}px`;
      canvas.getContext('2d')?.drawImage(buffer, 0, 0);
    },
    close() {
      void loading.destroy();
    },
  };
}
