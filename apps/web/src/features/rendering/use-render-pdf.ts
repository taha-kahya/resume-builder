import { createRenderPipeline, type DocumentContent } from '@resume-builder/core';
import { useCallback } from 'react';

import { useRenderingServices } from './rendering-services.ts';

const pipeline = createRenderPipeline();

/** Content → PDF: placeholders and layout in core, then the PDF renderer. */
export function useRenderPdf(): (content: DocumentContent) => Promise<Blob> {
  const { loadRenderer } = useRenderingServices();
  return useCallback(
    async (content) => {
      const renderer = await loadRenderer();
      return renderer.toPdf(pipeline.render(content));
    },
    [loadRenderer],
  );
}
