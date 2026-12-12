import { useState } from 'react';

import { downloadFile, toFileName } from '../../../shared/lib/download-file.ts';
import { useRenderPdf } from '../../rendering/use-render-pdf.ts';
import { useEditor } from '../state/editor-context.ts';

export type ExportStatus = 'idle' | 'exporting' | 'failed';

export interface ExportPdf {
  status: ExportStatus;
  exportPdf: () => Promise<void>;
}

/** Renders the document as it is now, not the debounced preview, and downloads it. */
export function useExportPdf(): ExportPdf {
  const { document, title } = useEditor();
  const renderPdf = useRenderPdf();
  const [status, setStatus] = useState<ExportStatus>('idle');

  const exportPdf = async () => {
    setStatus('exporting');
    try {
      downloadFile(await renderPdf(document), toFileName(title, 'pdf'));
      setStatus('idle');
    } catch {
      setStatus('failed');
    }
  };

  return { status, exportPdf };
}
