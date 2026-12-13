import { assertNever, type FieldPath, type SectionId } from '@resume-builder/core';

/** What the form panel shows. */
export type EditorSelection =
  | { kind: 'application' }
  | { kind: 'personal' }
  | { kind: 'design' }
  | { kind: 'history' }
  | { kind: 'findings' }
  | { kind: 'section'; sectionId: SectionId };

export const PERSONAL: EditorSelection = { kind: 'personal' };

/** The panel a field is edited in. */
export function selectionOf(path: FieldPath): EditorSelection {
  switch (path.scope) {
    case 'personal':
      return PERSONAL;
    case 'section':
    case 'entry':
      return { kind: 'section', sectionId: path.sectionId };
    default:
      return assertNever(path);
  }
}
