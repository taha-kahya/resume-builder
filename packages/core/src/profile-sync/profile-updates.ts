import type { EntryLocation } from '../document/operations/entries.ts';
import type { OverridablePath } from '../document/operations/overrides.ts';

/*
 * What detectProfileUpdates finds. See docs/architecture/data-model.md#profile-sync.
 */

/** What a group of updates applies to: the personal details or one entry. */
export type SyncTarget =
  { readonly scope: 'personal' } | ({ readonly scope: 'entry' } & EntryLocation);

/** One field whose value in the document differs from the profile's. */
export interface FieldChange {
  readonly path: OverridablePath;
  /** The value in the document. */
  readonly current: unknown;
  /** The value in the profile. */
  readonly incoming: unknown;
  /** Edited in this document, so the user must pick it explicitly. */
  readonly overridden: boolean;
}

/** A part of the document copied from a profile entry that has changed since. */
export interface PendingUpdate {
  readonly target: SyncTarget;
  /** The profile's current version, which the document's source takes once applied. */
  readonly version: number;
  readonly fields: readonly FieldChange[];
}

export interface ProfileUpdates {
  readonly pending: readonly PendingUpdate[];
  /** Entries whose profile entry was deleted. They are kept as they are. */
  readonly orphaned: readonly EntryLocation[];
}

/** The fields the review starts with selected: those not edited in this document. */
export function preselectedFields(update: PendingUpdate): FieldChange[] {
  return update.fields.filter((field) => !field.overridden);
}
