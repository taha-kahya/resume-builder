import type { RevisionSummary } from '@resume-builder/core';

/** "Sent to Spotify", or what kind of version it is when it has no label. */
export function revisionName({ label, kind }: Pick<RevisionSummary, 'label' | 'kind'>): string {
  return label ?? (kind === 'AUTO' ? 'Automatic save' : 'Saved version');
}
