import {
  formatDateRange,
  type ProfileEntryData,
  type ProfileEntryKind,
} from '@resume-builder/core';

type FieldName<Data> = Extract<keyof Data, string>;

/** One input of an entry form. The widget decides how the value is edited. */
export type FieldSpec<Data> =
  | { widget: 'text' | 'tags'; name: FieldName<Data>; label: string; placeholder?: string }
  | { widget: 'textarea' | 'lines' | 'period'; name: FieldName<Data>; label: string };

export interface EntrySummary {
  title: string;
  details: string;
}

/** How a kind of entry is named, edited and listed. */
export interface EntryKindSpec<Data> {
  /** Section heading, e.g. "Experience". */
  title: string;
  /** One entry, for labels like "Add experience". */
  singular: string;
  fields: readonly FieldSpec<Data>[];
  summarize: (data: Data) => EntrySummary;
}

const joined = (...parts: string[]) => parts.filter(Boolean).join(' · ');

/**
 * Every entry kind, described once. EntryForm and EntryRow render from these
 * specs, so adding a kind needs no new components.
 */
export const ENTRY_KINDS: { [K in ProfileEntryKind]: EntryKindSpec<ProfileEntryData<K>> } = {
  EXPERIENCE: {
    title: 'Experience',
    singular: 'experience',
    fields: [
      { widget: 'text', name: 'position', label: 'Position', placeholder: 'Backend Engineer' },
      { widget: 'text', name: 'company', label: 'Company' },
      { widget: 'text', name: 'location', label: 'Location' },
      { widget: 'period', name: 'period', label: 'Dates' },
      { widget: 'lines', name: 'highlights', label: 'Highlights' },
    ],
    summarize: (data) => ({
      title: data.position || 'Untitled position',
      details: joined(data.company, data.location, formatDateRange(data.period)),
    }),
  },
  EDUCATION: {
    title: 'Education',
    singular: 'education',
    fields: [
      { widget: 'text', name: 'institution', label: 'Institution' },
      { widget: 'text', name: 'degree', label: 'Degree', placeholder: 'BSc' },
      { widget: 'text', name: 'field', label: 'Field of study' },
      { widget: 'period', name: 'period', label: 'Dates' },
      { widget: 'text', name: 'gpa', label: 'GPA (optional)' },
      { widget: 'lines', name: 'highlights', label: 'Highlights' },
    ],
    summarize: (data) => ({
      title: data.institution || 'Untitled education',
      details: joined(data.degree, data.field, formatDateRange(data.period)),
    }),
  },
  PROJECT: {
    title: 'Projects',
    singular: 'project',
    fields: [
      { widget: 'text', name: 'name', label: 'Name' },
      { widget: 'text', name: 'role', label: 'Role' },
      { widget: 'text', name: 'url', label: 'URL', placeholder: 'https://' },
      { widget: 'period', name: 'period', label: 'Dates' },
      { widget: 'textarea', name: 'description', label: 'Description' },
      { widget: 'lines', name: 'highlights', label: 'Highlights' },
      {
        widget: 'tags',
        name: 'technologies',
        label: 'Technologies',
        placeholder: 'TypeScript, React',
      },
    ],
    summarize: (data) => ({
      title: data.name || 'Untitled project',
      details: joined(data.role, formatDateRange(data.period)),
    }),
  },
  SKILL_GROUP: {
    title: 'Skills',
    singular: 'skill group',
    fields: [
      { widget: 'text', name: 'name', label: 'Group', placeholder: 'Languages' },
      { widget: 'tags', name: 'skills', label: 'Skills', placeholder: 'TypeScript, Java, SQL' },
    ],
    summarize: (data) => ({
      title: data.name || 'Untitled group',
      details: data.skills.join(', '),
    }),
  },
};

/** Display order on the profile page, as on a typical CV. */
export const ENTRY_KIND_ORDER = [
  'EXPERIENCE',
  'EDUCATION',
  'PROJECT',
  'SKILL_GROUP',
] as const satisfies readonly ProfileEntryKind[];

/**
 * The spec of a kind, for code that handles any kind. TypeScript can't relate a
 * kind variable to its data type, and the form validates with the kind's schema anyway.
 */
export function specOf(kind: ProfileEntryKind): EntryKindSpec<Record<string, unknown>> {
  return ENTRY_KINDS[kind] as unknown as EntryKindSpec<Record<string, unknown>>;
}
