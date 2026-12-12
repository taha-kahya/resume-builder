import { DEFAULT_SECTION_TITLES } from '../document/create-document-content.ts';
import type { EntryFieldPath, FieldPath } from '../document/operations/fields.ts';
import type {
  DocumentContent,
  DocumentEntry,
  EntrySection,
  Section,
} from '../model/document-content.ts';
import { personalInfoSchema } from '../model/personal.ts';

/*
 * Walks the parts of a document that are printed, for the content handlers.
 * Only what is printed is checked: a hidden section can't make the CV wrong.
 */

/** An entry of a visible section, with where it is. */
export interface PrintedEntry {
  readonly section: EntrySection;
  readonly entry: DocumentEntry;
  /** Its position in the section, from 0. */
  readonly index: number;
}

export function visibleSections(content: DocumentContent): Section[] {
  return content.sections.filter((section) => section.visible);
}

export function printedEntries(content: DocumentContent): PrintedEntry[] {
  return visibleSections(content).flatMap((section) =>
    section.kind === 'summary'
      ? []
      : section.entries.map((entry: DocumentEntry, index) => ({ section, entry, index })),
  );
}

/** "Experience", or the kind's default title when the user cleared it. */
export function sectionName(section: Section): string {
  return section.title.trim() || DEFAULT_SECTION_TITLES[section.kind];
}

/** "Experience, entry 2": where an entry is, as the user sees it. */
export function describeEntry({ section, index }: PrintedEntry): string {
  return `${sectionName(section)}, entry ${String(index + 1)}`;
}

export function entryFieldPath({ section, entry }: PrintedEntry, field: string): EntryFieldPath {
  return { scope: 'entry', sectionId: section.id, entryId: entry.id, field };
}

/** A printed field, with its texts (one, or a list's items) and where it is. */
export interface PrintedField {
  readonly texts: readonly string[];
  readonly path: FieldPath;
  /** Where the field is, as the user sees it, e.g. "Experience, entry 2". */
  readonly where: string;
}

/** Every printed field: personal details, visible section titles and summaries, entry fields. */
export function printedFields(content: DocumentContent): PrintedField[] {
  return [
    ...personalFields(content),
    ...visibleSections(content).flatMap(sectionFields),
    ...printedEntries(content).flatMap(entryFields),
  ];
}

const PERSONAL_FIELDS = personalInfoSchema.keyof().options;

function personalFields({ personal }: DocumentContent): PrintedField[] {
  return PERSONAL_FIELDS.map((field) => ({
    texts: textsIn(personal.data[field]),
    path: { scope: 'personal', field },
    where: 'Personal details',
  }));
}

function sectionFields(section: Section): PrintedField[] {
  const where = sectionName(section);
  const field = (name: 'title' | 'text', text: string): PrintedField => ({
    texts: [text],
    path: { scope: 'section', sectionId: section.id, field: name },
    where,
  });
  return section.kind === 'summary'
    ? [field('title', section.title), field('text', section.text)]
    : [field('title', section.title)];
}

function entryFields(printed: PrintedEntry): PrintedField[] {
  const where = describeEntry(printed);
  return Object.entries(printed.entry.data).map(([field, value]) => ({
    texts: textsIn(value),
    path: entryFieldPath(printed, field),
    where,
  }));
}

/** Every string inside a JSON value: a field, a list of bullets, a list of links. */
function textsIn(value: unknown): string[] {
  if (typeof value === 'string') {
    return [value];
  }
  if (typeof value === 'object' && value !== null) {
    return Object.values(value).flatMap(textsIn);
  }
  return [];
}
