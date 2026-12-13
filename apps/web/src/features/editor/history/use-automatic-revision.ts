import { truncateText } from '@resume-builder/core';

import { useSaveRevision } from './use-revisions.ts';

/**
 * Saves the current content as an automatic revision, for use right before a
 * risky operation (restoring a version, applying profile updates). The
 * returned promise rejects if saving fails, so the operation can be skipped
 * rather than run unprotected.
 */
export function useSaveAutomaticRevision(): (label: string) => Promise<void> {
  const { mutateAsync } = useSaveRevision();
  return async (label) => {
    // Labels quote other names, so they may need shortening to stay valid.
    await mutateAsync({ kind: 'AUTO', label: truncateText(label) });
  };
}
