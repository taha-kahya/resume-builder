import type { DocumentContent } from '../../model/document-content.ts';
import { assertNever } from '../../shared/assert-never.ts';
import { getEntry, replaceEntry } from './entries.ts';
import type { FieldPath } from './fields.ts';

/*
 * Override tracking: which fields of a profile-sourced entry (or of the personal
 * details) were edited in this document. See docs/architecture/data-model.md#profile-sync.
 */

/** A field that can be copied from the profile, and so can be overridden. */
export type OverridablePath = Exclude<FieldPath, { scope: 'section' }>;

export function isOverridable(path: FieldPath): path is OverridablePath {
  return path.scope !== 'section';
}

/** True if the field's entry (or the personal details) was copied from the profile. */
export function isSourced(content: DocumentContent, path: OverridablePath): boolean {
  switch (path.scope) {
    case 'personal':
      return content.personal.source !== null;
    case 'entry':
      return getEntry(content, path).source !== null;
    default:
      return assertNever(path);
  }
}

export function isOverridden(content: DocumentContent, path: OverridablePath): boolean {
  return overriddenFields(content, path).includes(path.field);
}

/** Marks the field as edited in this document, or clears the mark. */
export function setOverridden(
  content: DocumentContent,
  path: OverridablePath,
  overridden: boolean,
): DocumentContent {
  switch (path.scope) {
    case 'personal': {
      const fields = toggle(content.personal.overriddenFields, path.field, overridden);
      return { ...content, personal: { ...content.personal, overriddenFields: fields } };
    }
    case 'entry': {
      const entry = getEntry(content, path);
      const fields = toggle<string>(entry.overriddenFields, path.field, overridden);
      // replaceEntry validates the field names against the entry's kind.
      return replaceEntry(content, path, { ...entry, overriddenFields: fields });
    }
    default:
      return assertNever(path);
  }
}

function toggle<T>(items: readonly T[], item: T, present: boolean): T[] {
  const others = items.filter((existing) => existing !== item);
  return present ? [...others, item] : others;
}

function overriddenFields(content: DocumentContent, path: OverridablePath): readonly string[] {
  switch (path.scope) {
    case 'personal':
      return content.personal.overriddenFields;
    case 'entry':
      return getEntry(content, path).overriddenFields;
    default:
      return assertNever(path);
  }
}
