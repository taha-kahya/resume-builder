import type { DocumentRenderer } from '@resume-builder/core';
import { createContext, useContext } from 'react';

/** Turns a RenderTree into a PDF file. The view type is not used by the app's screens. */
export type PdfRenderer = DocumentRenderer<unknown, Blob>;

export interface DrawOptions {
  /** The page, from 0. */
  index: number;
  /** 1 is actual size. */
  zoom: number;
  /** Once aborted, the drawing is not put on the canvas. */
  signal: AbortSignal;
}

/** The pages of an opened PDF, drawn onto canvases for the preview. */
export interface PdfPages {
  readonly count: number;
  /** Draws a page. The canvas keeps its old picture until the new one is ready. */
  draw: (canvas: HTMLCanvasElement, options: DrawOptions) => Promise<void>;
  /** Frees the PDF; the pages can't be drawn afterwards. */
  close: () => void;
}

/**
 * What the preview and export need from the PDF libraries. Both load on first
 * use, so the libraries are not part of the app's first download; tests pass
 * fakes through <RenderingServicesContext>.
 */
export interface RenderingServices {
  loadRenderer: () => Promise<PdfRenderer>;
  openPdf: (pdf: Blob) => Promise<PdfPages>;
}

let renderer: Promise<PdfRenderer> | undefined;

/** The real services: react-pdf for rendering, pdf.js for drawing pages. */
export const browserRenderingServices: RenderingServices = {
  loadRenderer() {
    renderer ??= import('./react-pdf/ReactPdfAdapter.tsx').then(
      ({ ReactPdfAdapter }) => new ReactPdfAdapter(),
    );
    return renderer;
  },
  async openPdf(pdf) {
    const { openPdf } = await import('./pdfjs/open-pdf.ts');
    return openPdf(pdf);
  },
};

export const RenderingServicesContext = createContext<RenderingServices>(browserRenderingServices);

export function useRenderingServices(): RenderingServices {
  return useContext(RenderingServicesContext);
}
