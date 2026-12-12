import { Download } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../../shared/ui/index.ts';
import { countFindings, describeCounts } from '../validation/finding-counts.ts';
import { useFindings } from '../validation/findings-context.ts';
import { useExportPdf } from './use-export-pdf.ts';

export interface ExportButtonProps {
  /** Opens the findings panel, to fix the errors first. */
  onShowFindings: () => void;
}

/**
 * Downloads the CV as a PDF; says so if that fails. Runs the checks first:
 * with errors, it asks whether to review them or export anyway. Warnings
 * alone don't interrupt.
 */
export function ExportButton({ onShowFindings }: ExportButtonProps) {
  const { status, exportPdf } = useExportPdf();
  const errors = countFindings(useFindings()).error;
  const [confirming, setConfirming] = useState(false);
  const runExport = () => {
    setConfirming(false);
    void exportPdf();
  };

  return (
    <div className="relative flex items-center gap-2">
      {status === 'failed' && (
        <span role="alert" className="text-xs text-danger">
          Export failed. Try again.
        </span>
      )}
      <Button
        variant="primary"
        disabled={status === 'exporting'}
        onClick={() => {
          if (errors > 0) {
            setConfirming(true);
          } else {
            runExport();
          }
        }}
      >
        <Download size={16} strokeWidth={1.5} aria-hidden />
        {status === 'exporting' ? 'Exporting…' : 'Export PDF'}
      </Button>
      {confirming && (
        <div
          role="group"
          aria-label="Export with errors?"
          className="absolute top-full right-0 z-20 mt-2 flex w-72 flex-col gap-3 rounded-card border border-rule bg-paper p-4 shadow-float"
        >
          <p>This CV has {describeCounts({ error: errors, warning: 0 })}. Export it anyway?</p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={runExport}>
              Export anyway
            </Button>
            <Button
              onClick={() => {
                setConfirming(false);
                onShowFindings();
              }}
            >
              Review
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
