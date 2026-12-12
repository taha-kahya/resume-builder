import type { FieldPath } from '../document/operations/fields.ts';

/** An error should be fixed before the CV is sent; a warning is worth a look. */
export type FindingSeverity = 'error' | 'warning';

/** What kind of problem a finding reports; stable, so clients can group or count them. */
export type FindingCode =
  | 'invalid-document'
  | 'missing-field'
  | 'unresolved-placeholder'
  | 'unknown-placeholder'
  | 'date-order'
  | 'future-date'
  | 'empty-section';

/** One problem in a document, found by validation. */
export interface Finding {
  readonly code: FindingCode;
  readonly severity: FindingSeverity;
  /** A sentence the user can read, saying where the problem is. */
  readonly message: string;
  /** The field to jump to, or null when no single field is at fault. */
  readonly path: FieldPath | null;
}

/** GET /documents/:id/validation: every finding, in chain order. */
export interface ValidationReport {
  readonly findings: readonly Finding[];
}
