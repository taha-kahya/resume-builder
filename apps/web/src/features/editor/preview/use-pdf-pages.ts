import { useEffect, useState } from 'react';

import { useRenderingServices, type PdfPages } from '../../rendering/rendering-services.ts';

/**
 * The pages of `pdf`, ready to draw. The previous pages stay until the new
 * ones are open, so the preview never goes blank; replaced pages are closed.
 */
export function usePdfPages(pdf: Blob | undefined): PdfPages | undefined {
  const { openPdf } = useRenderingServices();
  const [pages, setPages] = useState<PdfPages>();

  useEffect(() => {
    if (pdf === undefined) {
      return;
    }
    let current = true;
    openPdf(pdf).then(
      (opened) => {
        if (current) {
          setPages(opened);
        } else {
          opened.close();
        }
      },
      () => {
        // An unreadable PDF leaves the previous pages on screen.
      },
    );
    return () => {
      current = false;
    };
  }, [pdf, openPdf]);

  useEffect(
    () => () => {
      pages?.close();
    },
    [pages],
  );

  return pages;
}
