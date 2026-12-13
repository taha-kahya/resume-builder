import {
  dateRangeSchema,
  ENTRY_KIND_OF_SECTION,
  formatDateRange,
  getEntry,
  getEntrySection,
  linkSchema,
  type DocumentContent,
  type OverridablePath,
  type SourcedPart,
} from '@resume-builder/core';

import { specOf } from '../../profile/index.ts';
import { PERSONAL_FIELD_LABELS } from '../panels/personal-labels.ts';

/** How the review names a part: "Backend Engineer", in "Experience". */
export interface PartName {
  title: string;
  /** The section it is in; empty for the personal details. */
  section: string;
}

export function partName(content: DocumentContent, part: SourcedPart): PartName {
  if (part.scope === 'personal') {
    return { title: 'Personal details', section: '' };
  }
  const spec = specOf(ENTRY_KIND_OF_SECTION[getEntrySection(content, part.sectionId).kind]);
  return { title: spec.summarize(getEntry(content, part).data).title, section: spec.title };
}

/** "Position", "Links": the label the field has in the editor. */
export function fieldLabel(content: DocumentContent, path: OverridablePath): string {
  if (path.scope === 'personal') {
    return PERSONAL_FIELD_LABELS[path.field];
  }
  const { fields } = specOf(ENTRY_KIND_OF_SECTION[getEntrySection(content, path.sectionId).kind]);
  return fields.find((spec) => spec.name === path.field)?.label ?? path.field;
}

/** A field's value as lines of text: one per list item, dates and links spelled out. */
export function valueLines(value: unknown): string[] {
  if (typeof value === 'string') {
    return value.trim() === '' ? [] : [value];
  }
  if (Array.isArray(value)) {
    return value.flatMap(valueLines);
  }
  const range = dateRangeSchema.safeParse(value);
  if (range.success) {
    return valueLines(formatDateRange(range.data));
  }
  const link = linkSchema.safeParse(value);
  if (link.success) {
    return [[link.data.label, link.data.url].filter(Boolean).join(': ')];
  }
  return [JSON.stringify(value)];
}
