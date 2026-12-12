import type { EntrySectionKind } from './document-content.ts';
import type { ProfileEntryKind } from './profile.ts';

/** The document section each kind of profile entry goes into, in CV order. */
export const SECTION_KIND_OF_ENTRY = {
  EXPERIENCE: 'experience',
  EDUCATION: 'education',
  PROJECT: 'projects',
  SKILL_GROUP: 'skills',
} as const satisfies Record<ProfileEntryKind, EntrySectionKind>;

/** The kind of profile entry a document section holds. */
export const ENTRY_KIND_OF_SECTION = {
  experience: 'EXPERIENCE',
  education: 'EDUCATION',
  projects: 'PROJECT',
  skills: 'SKILL_GROUP',
} as const satisfies Record<EntrySectionKind, ProfileEntryKind>;
