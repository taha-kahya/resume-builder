import type {
  DocumentContent,
  DocumentPersonal,
  EntryOfKind,
  EntrySectionKind,
  SectionOfKind,
  Theme,
} from '../model/document-content.ts';
import { entryIdSchema, sectionIdSchema } from '../model/ids.ts';
import { uniqueId } from './ids.ts';
import {
  anEducation,
  anExperience,
  aPersonalInfo,
  aProject,
  aSkillGroup,
} from './profile-builders.ts';

const ENTRY_DATA = {
  education: anEducation,
  experience: anExperience,
  projects: aProject,
  skills: aSkillGroup,
} satisfies { [K in EntrySectionKind]: () => EntryOfKind<K>['data'] };

const SECTION_TITLES: Record<EntrySectionKind, string> = {
  education: 'Education',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
};

/** A document entry of the given kind, not linked to the profile. */
export function aDocumentEntry<K extends EntrySectionKind>(
  kind: K,
  overrides: Partial<EntryOfKind<K>> = {},
): EntryOfKind<K> {
  const entry = {
    id: entryIdSchema.parse(uniqueId('entry')),
    data: ENTRY_DATA[kind](),
    source: null,
    overriddenFields: [],
    ...overrides,
  };
  // TypeScript can't relate `kind` to the data picked for it; the lookup table above can.
  return entry as EntryOfKind<K>;
}

/** A visible section of the given kind with one default entry. */
export function anEntrySection<K extends EntrySectionKind>(
  kind: K,
  overrides: Partial<Omit<SectionOfKind<K>, 'kind'>> = {},
): SectionOfKind<K> {
  const section = {
    id: sectionIdSchema.parse(uniqueId('section')),
    kind,
    title: SECTION_TITLES[kind],
    visible: true,
    entries: [aDocumentEntry(kind)],
    ...overrides,
  };
  return section as SectionOfKind<K>;
}

export function aSummarySection(
  overrides: Partial<Omit<SectionOfKind<'summary'>, 'kind'>> = {},
): SectionOfKind<'summary'> {
  return {
    id: sectionIdSchema.parse(uniqueId('section')),
    kind: 'summary',
    title: 'Summary',
    visible: true,
    text: 'Engineer who likes clean code.',
    ...overrides,
  };
}

export function aDocumentPersonal(overrides: Partial<DocumentPersonal> = {}): DocumentPersonal {
  return { data: aPersonalInfo(), source: null, overriddenFields: [], ...overrides };
}

export function aTheme(overrides: Partial<Theme> = {}): Theme {
  return {
    fontFamily: 'inter',
    accentColor: '#2b4c7e',
    baseFontSize: 10.5,
    spacing: 'normal',
    ...overrides,
  };
}

/** A valid document with a summary and an experience section. */
export function aDocumentContent(overrides: Partial<DocumentContent> = {}): DocumentContent {
  return {
    schemaVersion: 1,
    application: { company: '', role: '', notes: '' },
    personal: aDocumentPersonal(),
    sections: [aSummarySection(), anEntrySection('experience')],
    layout: { id: 'single-column' },
    theme: aTheme(),
    ...overrides,
  };
}
