import type { Profile } from '@resume-builder/core';
import { Download, Upload } from 'lucide-react';
import { useState } from 'react';

import { Button } from '../../../shared/ui/index.ts';
import { ImportJsonResumeDialog } from './ImportJsonResumeDialog.tsx';
import { useExportJsonResume } from './use-json-resume.ts';

export interface JsonResumeActionsProps {
  profile: Profile;
}

/** The profile page's header actions: import from and export to JSON Resume. */
export function JsonResumeActions({ profile }: JsonResumeActionsProps) {
  const [importing, setImporting] = useState(false);
  const exportFile = useExportJsonResume();

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-3">
        <Button
          disabled={exportFile.isPending}
          onClick={() => {
            exportFile.mutate();
          }}
        >
          <Download size={16} strokeWidth={1.5} aria-hidden />
          Export JSON Resume
        </Button>
        <Button
          onClick={() => {
            setImporting(true);
          }}
        >
          <Upload size={16} strokeWidth={1.5} aria-hidden />
          Import JSON Resume
        </Button>
      </div>
      {exportFile.isError && (
        <p role="alert" className="text-sm text-danger">
          Couldn't export your profile. Try again.
        </p>
      )}
      {importing && (
        <ImportJsonResumeDialog
          profile={profile}
          onClose={() => {
            setImporting(false);
          }}
        />
      )}
    </div>
  );
}
