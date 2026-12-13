import type { Profile } from '@resume-builder/core';
import { useState } from 'react';

import { Button, Dialog } from '../../../shared/ui/index.ts';
import { isEmptyImport, previewImport, type ImportPreview } from './import-preview.ts';
import { ImportPreviewSummary } from './ImportPreviewSummary.tsx';
import { useImportJsonResume } from './use-json-resume.ts';

export interface ImportJsonResumeDialogProps {
  profile: Profile;
  onClose: () => void;
}

/**
 * Choose a JSON Resume file, see what it would add, then import it. The file is
 * checked here first, so problems show before anything is sent; the server checks again.
 */
export function ImportJsonResumeDialog({ profile, onClose }: ImportJsonResumeDialogProps) {
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const importFile = useImportJsonResume();
  const ready = preview?.status === 'ready' && !isEmptyImport(preview) ? preview : null;

  const choose = async (file: File | undefined) => {
    importFile.reset();
    setPreview(file ? previewImport(await file.text(), profile) : null);
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      title="Import JSON Resume"
      description="Add work, education, projects and skills from a JSON Resume file."
      footer={
        <>
          {importFile.isError && (
            <p role="alert" className="mr-auto text-sm text-danger">
              Couldn't import the file. Nothing was added. Try again.
            </p>
          )}
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={ready === null || importFile.isPending}
            onClick={() => {
              if (ready) {
                importFile.mutate(ready.file, { onSuccess: onClose });
              }
            }}
          >
            Import
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-2">
          <span className="font-medium">JSON Resume file</span>
          <input
            type="file"
            accept=".json,application/json"
            onChange={(event) => void choose(event.target.files?.[0])}
            className="text-sm file:mr-3 file:h-9 file:rounded-control file:border file:border-rule file:bg-paper file:px-4 file:font-medium file:text-ink hover:file:bg-desk"
          />
        </label>
        {preview && <ImportPreviewSummary preview={preview} />}
      </div>
    </Dialog>
  );
}
