import type { z } from 'zod';

import {
  documentContentSchema,
  type DocumentContent,
  type EntrySection,
} from '../model/document-content.ts';
import { entryIdSchema, sectionIdSchema, type SectionId } from '../model/ids.ts';
import { personalInfoSchema } from '../model/personal.ts';
import type { FieldPath } from '../document/operations/fields.ts';
import type { Finding } from './finding.ts';
import { ValidationHandler, type ValidationContext } from './validation-handler.ts';

/**
 * Checks the document against its schema: lengths, formats, unique ids.
 * The editor's types can't express all of these, so a document may break one
 * while it is edited. An invalid document stops the chain: later handlers can
 * rely on a well-formed document.
 */
export class SchemaHandler extends ValidationHandler {
  protected check({ content }: ValidationContext): readonly Finding[] {
    const result = documentContentSchema.safeParse(content);
    return result.success ? [] : result.error.issues.map((issue) => toFinding(content, issue));
  }

  protected override shouldContinue(findings: readonly Finding[]): boolean {
    return !findings.some((finding) => finding.code === 'invalid-document');
  }
}

function toFinding(content: DocumentContent, issue: z.core.$ZodIssue): Finding {
  const where = issue.path.length > 0 ? issue.path.map(String).join('.') : 'the document';
  return {
    code: 'invalid-document',
    severity: 'error',
    message: `Invalid value at ${where}: ${issue.message}`,
    path: fieldPathOf(content, issue.path),
  };
}

const PERSONAL_FIELDS = personalInfoSchema.keyof();

/** The editable field a schema issue points into, if any, so the user can jump to it. */
function fieldPathOf(
  content: DocumentContent,
  issuePath: readonly PropertyKey[],
): FieldPath | null {
  const [root, ...rest] = issuePath;
  if (root === 'personal') {
    return personalFieldPath(rest);
  }
  return root === 'sections' ? sectionFieldPath(content, rest) : null;
}

/** ['data', field, ...] inside the personal details. */
function personalFieldPath([data, field]: readonly PropertyKey[]): FieldPath | null {
  const personalField = PERSONAL_FIELDS.safeParse(field);
  return data === 'data' && personalField.success
    ? { scope: 'personal', field: personalField.data }
    : null;
}

/** [index, 'title' | 'text'] or [index, 'entries', ...] in the sections. */
function sectionFieldPath(
  content: DocumentContent,
  [index, child, ...rest]: readonly PropertyKey[],
): FieldPath | null {
  const section = typeof index === 'number' ? content.sections.at(index) : undefined;
  const sectionId = sectionIdSchema.safeParse(section?.id);
  if (section === undefined || !sectionId.success) {
    return null;
  }
  if (child === 'title' || child === 'text') {
    return { scope: 'section', sectionId: sectionId.data, field: child };
  }
  return child === 'entries' && section.kind !== 'summary'
    ? entryFieldPath(section, sectionId.data, rest)
    : null;
}

/** [index, 'data', field, ...] in a section's entries. */
function entryFieldPath(
  section: EntrySection,
  sectionId: SectionId,
  [index, data, field]: readonly PropertyKey[],
): FieldPath | null {
  const entry = typeof index === 'number' ? section.entries.at(index) : undefined;
  const entryId = entryIdSchema.safeParse(entry?.id);
  return entryId.success && data === 'data' && typeof field === 'string'
    ? { scope: 'entry', sectionId, entryId: entryId.data, field }
    : null;
}
