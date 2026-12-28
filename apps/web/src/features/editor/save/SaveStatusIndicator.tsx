import { assertNever } from '@resume-builder/core';
import { Check } from 'lucide-react';

import { Button } from '../../../shared/ui/index.ts';
import type { Autosave } from './use-autosave.ts';

/** "Saving…", "Saved", or a way to retry, in the top bar. */
export function SaveStatusIndicator({ status, saveNow }: Autosave) {
  return (
    <span
      role="status"
      aria-label="Save status"
      className="flex items-center gap-1.5 text-xs text-ink-muted"
    >
      {describe(status, saveNow)}
    </span>
  );
}

function describe(status: Autosave['status'], saveNow: () => void) {
  switch (status) {
    case 'saved':
      return (
        <>
          <Check size={14} strokeWidth={1.5} aria-hidden className="text-success" />
          Saved
        </>
      );
    case 'unsaved':
      return 'Unsaved changes';
    case 'saving':
      return 'Saving…';
    case 'error':
      return (
        <>
          <span className="text-danger">Not saved</span>
          <Button variant="ghost" className="h-7 px-2" onClick={saveNow}>
            Retry
          </Button>
        </>
      );
    case 'paused':
      return <span className="text-danger">Autosave paused</span>;
    case 'conflict':
      return <span className="text-danger">Not saved</span>;
    default:
      return assertNever(status);
  }
}
