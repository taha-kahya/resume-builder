import type { DocumentContent, RevisionSummary } from '@resume-builder/core';
import { createContext, useContext } from 'react';

/** A revision shown on the desk instead of the current document. */
export interface PreviewedRevision {
  readonly revision: RevisionSummary;
  readonly content: DocumentContent;
}

export interface RevisionPreview {
  readonly previewed: PreviewedRevision | null;
  readonly setPreviewed: (previewed: PreviewedRevision | null) => void;
}

export const RevisionPreviewContext = createContext<RevisionPreview | null>(null);

export function useRevisionPreview(): RevisionPreview {
  const preview = useContext(RevisionPreviewContext);
  if (preview === null) {
    throw new Error('useRevisionPreview must be used inside <RevisionPreviewContext>');
  }
  return preview;
}
