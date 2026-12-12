import { Download } from 'lucide-react';

import { Button } from '../../../shared/ui/index.ts';
import { useExportPdf } from './use-export-pdf.ts';

/** Downloads the CV as a PDF; says so if that fails. */
export function ExportButton() {
  const { status, exportPdf } = useExportPdf();

  return (
    <div className="flex items-center gap-2">
      {status === 'failed' && (
        <span role="alert" className="text-xs text-danger">
          Export failed. Try again.
        </span>
      )}
      <Button
        variant="primary"
        disabled={status === 'exporting'}
        onClick={() => {
          void exportPdf();
        }}
      >
        <Download size={16} strokeWidth={1.5} aria-hidden />
        {status === 'exporting' ? 'Exporting…' : 'Export PDF'}
      </Button>
    </div>
  );
}
