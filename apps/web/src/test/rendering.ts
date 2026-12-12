import type { RenderTree } from '@resume-builder/core';
import { vi } from 'vitest';

import type { PdfPages, RenderingServices } from '../features/rendering/rendering-services.ts';

/**
 * Rendering services for tests: no PDF libraries, which don't run in jsdom.
 * Each "PDF" holds the JSON of the tree it came from, and has `pageCount` pages.
 */
export function fakeRenderingServices({ pageCount = 1 } = {}) {
  const toPdf = vi.fn((tree: RenderTree) => Promise.resolve(new Blob([JSON.stringify(tree)])));
  const draw = vi.fn<PdfPages['draw']>(() => Promise.resolve());
  const openPdf = vi.fn((_pdf: Blob) =>
    Promise.resolve<PdfPages>({ count: pageCount, draw, close: vi.fn() }),
  );
  const services: RenderingServices = {
    loadRenderer: () => Promise.resolve({ toView: () => null, toPdf }),
    openPdf,
  };
  return { services, toPdf, openPdf, draw };
}
