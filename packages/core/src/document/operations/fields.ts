import type { DocumentContent } from '../../model/document-content.ts';
import type { SectionId } from '../../model/ids.ts';
import { personalInfoSchema, type PersonalInfo } from '../../model/personal.ts';
import { assertNever } from '../../shared/assert-never.ts';
import { InvalidEditError } from '../errors.ts';
import { getEntry, replaceEntry, type EntryLocation } from './entries.ts';
import { getSection, replaceSection } from './sections.ts';

/** Addresses a field of an entry's data, e.g. an experience's position. */
export type EntryFieldPath = { readonly scope: 'entry'; readonly field: string } & EntryLocation;

/** Addresses one editable value: a personal detail, a section's title or text, or an entry field. */
export type FieldPath =
  | { readonly scope: 'personal'; readonly field: keyof PersonalInfo }
  | { readonly scope: 'section'; readonly sectionId: SectionId; readonly field: 'title' | 'text' }
  | EntryFieldPath;

export function getField(content: DocumentContent, path: FieldPath): unknown {
  switch (path.scope) {
    case 'personal':
      return content.personal.data[path.field];
    case 'section':
      return fieldOf(getSection(content, path.sectionId), path.field);
    case 'entry':
      return fieldOf(getEntry(content, path).data, path.field);
    default:
      return assertNever(path);
  }
}

/** Sets one value. The result is validated, so a wrong type or an unknown field throws. */
export function setField(
  content: DocumentContent,
  path: FieldPath,
  value: unknown,
): DocumentContent {
  switch (path.scope) {
    case 'personal':
      return setPersonalField(content, path.field, value);
    case 'section': {
      const section = getSection(content, path.sectionId);
      fieldOf(section, path.field);
      return replaceSection(content, path.sectionId, { ...section, [path.field]: value });
    }
    case 'entry': {
      const entry = getEntry(content, path);
      fieldOf(entry.data, path.field);
      return replaceEntry(content, path, {
        ...entry,
        data: { ...entry.data, [path.field]: value },
      });
    }
    default:
      return assertNever(path);
  }
}

/** True when both paths address the same value. */
export function isSameField(a: FieldPath, b: FieldPath): boolean {
  return fieldKey(a) === fieldKey(b);
}

/** A string naming the value a path addresses: equal paths have equal keys. */
export function fieldKey(path: FieldPath): string {
  switch (path.scope) {
    case 'personal':
      return `personal/${path.field}`;
    case 'section':
      return `section/${path.sectionId}/${path.field}`;
    case 'entry':
      return `entry/${path.sectionId}/${path.entryId}/${path.field}`;
    default:
      return assertNever(path);
  }
}

function setPersonalField(
  content: DocumentContent,
  field: keyof PersonalInfo,
  value: unknown,
): DocumentContent {
  const result = personalInfoSchema.safeParse({ ...content.personal.data, [field]: value });
  if (!result.success) {
    throw InvalidEditError.fromZod(result.error);
  }
  return { ...content, personal: { ...content.personal, data: result.data } };
}

/** Reads a field, rejecting names the object doesn't have (zod would silently drop them). */
function fieldOf(object: object, field: string): unknown {
  if (!Object.hasOwn(object, field)) {
    throw new InvalidEditError(`Unknown field "${field}"`);
  }
  return (object as Record<string, unknown>)[field];
}
