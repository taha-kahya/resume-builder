import {
  CURRENT_SCHEMA_VERSION,
  documentContentSchema,
  type ApplicationContext,
  type DocumentContent,
  type EntrySectionKind,
  type LayoutId,
  type SectionKind,
  type Theme,
} from '../model/document-content.ts';
import type { Profile, ProfileEntry, ProfileEntryKind } from '../model/profile.ts';
import { DocumentError } from './errors.ts';

export const DEFAULT_SECTION_TITLES: Readonly<Record<SectionKind, string>> = {
  summary: 'Summary',
  experience: 'Experience',
  education: 'Education',
  projects: 'Projects',
  skills: 'Skills',
};

export const DEFAULT_THEME: Readonly<Theme> = {
  fontFamily: 'inter',
  accentColor: '#2b4c7e',
  baseFontSize: 10.5,
  spacing: 'normal',
};

/** Which document section each kind of profile entry goes into, in display order. */
const SECTION_OF_KIND: Readonly<Record<ProfileEntryKind, EntrySectionKind>> = {
  EXPERIENCE: 'experience',
  EDUCATION: 'education',
  PROJECT: 'projects',
  SKILL_GROUP: 'skills',
};

export interface DocumentContentOptions {
  layout: LayoutId;
  /** Profile entries to copy; each must exist in the profile. */
  profileEntryIds: readonly string[];
  application: ApplicationContext;
}

/** A selected profile entry id that isn't in the profile. */
export class UnknownProfileEntryError extends DocumentError {
  constructor(readonly profileEntryId: string) {
    super(`Profile entry "${profileEntryId}" not found`);
  }
}

/**
 * The content of a new document: the profile's personal details and the selected
 * entries, each copied with a link to its source (docs/architecture/data-model.md#profile-sync),
 * plus an empty summary. Every section is created, even without entries, so it can be
 * filled in later. `newId` creates section and entry ids.
 */
export function createDocumentContent(
  profile: Profile,
  { layout, profileEntryIds, application }: DocumentContentOptions,
  newId: () => string = () => crypto.randomUUID(),
): DocumentContent {
  const selected = selectEntries(profile.entries, profileEntryIds);
  const entrySections = Object.entries(SECTION_OF_KIND).map(([kind, sectionKind]) => ({
    id: newId(),
    kind: sectionKind,
    title: DEFAULT_SECTION_TITLES[sectionKind],
    visible: true,
    entries: selected
      .filter((entry) => entry.kind === kind)
      .map((entry) => copyEntry(entry, newId)),
  }));

  // Parsing checks that every entry fits its section and brands the new ids.
  return documentContentSchema.parse({
    schemaVersion: CURRENT_SCHEMA_VERSION,
    application,
    personal: {
      data: profile.personal,
      source: { version: profile.personalVersion },
      overriddenFields: [],
    },
    sections: [
      {
        id: newId(),
        kind: 'summary',
        title: DEFAULT_SECTION_TITLES.summary,
        visible: true,
        text: '',
      },
      ...entrySections,
    ],
    layout: { id: layout },
    theme: DEFAULT_THEME,
  });
}

/** A document entry copied from a profile entry, remembering which version it copied. */
function copyEntry({ id, version, data }: ProfileEntry, newId: () => string) {
  return { id: newId(), data, source: { profileEntryId: id, version }, overriddenFields: [] };
}

/** The selected entries in profile order (by position within each kind). */
function selectEntries(entries: readonly ProfileEntry[], ids: readonly string[]): ProfileEntry[] {
  const known = new Set<string>(entries.map((entry) => entry.id));
  const unknown = ids.find((id) => !known.has(id));
  if (unknown !== undefined) {
    throw new UnknownProfileEntryError(unknown);
  }
  const wanted = new Set(ids);
  return entries.filter((entry) => wanted.has(entry.id)).sort((a, b) => a.position - b.position);
}
