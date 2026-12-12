import type { EntrySectionKind } from '../model/document-content.ts';

/** How one entry of each section kind is called in command labels. */
export const ENTRY_LABELS: Record<EntrySectionKind, string> = {
  education: 'education',
  experience: 'experience',
  projects: 'project',
  skills: 'skill group',
};
