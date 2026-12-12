import { createRenderPipeline, type DocumentContent } from '@resume-builder/core';
import { useEffect, useState } from 'react';

import { useRenderingServices } from '../../rendering/rendering-services.ts';
import { useDebouncedValue } from '../../../shared/hooks/use-debounced-value.ts';

/** How long typing must pause before the preview is rendered again. */
export const PREVIEW_DELAY_MS = 400;

const pipeline = createRenderPipeline();

interface Rendered {
  /** The content this result was rendered from. */
  source: DocumentContent;
  /** The latest PDF that rendered; kept when a later render fails. */
  pdf: Blob | undefined;
  failed: boolean;
}

export interface PreviewPdf {
  pdf: Blob | undefined;
  /** The content has changed since the PDF was rendered. */
  updating: boolean;
  /** The latest render failed; `pdf` is from before it. */
  failed: boolean;
}

/**
 * The document as a PDF, rendered again once typing pauses. A render that
 * finishes after a newer one has started is thrown away.
 */
export function usePreviewPdf(content: DocumentContent): PreviewPdf {
  const { loadRenderer } = useRenderingServices();
  const settled = useDebouncedValue(content, PREVIEW_DELAY_MS);
  const [rendered, setRendered] = useState<Rendered>();

  useEffect(() => {
    let current = true;
    loadRenderer()
      .then((renderer) => renderer.toPdf(pipeline.render(settled)))
      .then(
        (pdf) => {
          if (current) {
            setRendered({ source: settled, pdf, failed: false });
          }
        },
        () => {
          if (current) {
            setRendered((previous) => ({ source: settled, pdf: previous?.pdf, failed: true }));
          }
        },
      );
    return () => {
      current = false;
    };
  }, [settled, loadRenderer]);

  return {
    pdf: rendered?.pdf,
    updating: rendered?.source !== content,
    failed: rendered?.failed ?? false,
  };
}
