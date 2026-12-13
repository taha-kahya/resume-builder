import type { Profile, ProfileEntry, ProfileEntryKind } from '../model/profile.ts';
import { personalToJsonResume } from './basics-mapping.ts';
import { JSON_RESUME_SCHEMA_URL, type JsonResume } from './json-resume-schema.ts';
import { EDUCATION, PROJECTS, SKILLS, WORK, type SectionMapping } from './section-mappings.ts';

/**
 * The profile as a JSON Resume document. Importing it into an empty profile gives
 * the same profile, except that a period with a start and no end yet comes back
 * as ongoing: JSON Resume has no way to say "end not filled in".
 */
export function toJsonResume(profile: Profile): JsonResume {
  return {
    $schema: JSON_RESUME_SCHEMA_URL,
    basics: personalToJsonResume(profile.personal),
    work: exportSection(WORK, profile),
    education: exportSection(EDUCATION, profile),
    projects: exportSection(PROJECTS, profile),
    skills: exportSection(SKILLS, profile),
  };
}

/** The entries of the mapping's kind, in profile order. */
function exportSection<K extends ProfileEntryKind, Item extends object>(
  mapping: SectionMapping<K, Item>,
  { entries }: Profile,
): Item[] {
  return entries
    .filter((entry): entry is Extract<ProfileEntry, { kind: K }> => entry.kind === mapping.kind)
    .sort((a, b) => a.position - b.position)
    .map((entry) => mapping.fromEntry(entry));
}
