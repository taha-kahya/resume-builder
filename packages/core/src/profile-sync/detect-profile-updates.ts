import type { EntryLocation } from '../document/operations/entries.ts';
import { getField } from '../document/operations/fields.ts';
import { isOverridden, type OverridablePath } from '../document/operations/overrides.ts';
import type { DocumentContent, DocumentEntry } from '../model/document-content.ts';
import { ENTRY_KIND_OF_SECTION } from '../model/entry-kinds.ts';
import { personalInfoSchema } from '../model/personal.ts';
import type { Profile, ProfileEntry } from '../model/profile.ts';
import { isJsonEqual } from '../shared/json-equal.ts';
import type { FieldChange, PendingUpdate, ProfileUpdates } from './profile-updates.ts';

/**
 * Compares the parts of a document copied from the profile with the profile.
 * A part is pending when its profile source has a newer version and at least one
 * field differs; a newer version with equal values needs nothing from the user.
 * Overridden fields are listed too, marked as such, since the profile may have
 * changed them; only the user can tell whether their edit should win.
 */
export function detectProfileUpdates(content: DocumentContent, profile: Profile): ProfileUpdates {
  const pending: PendingUpdate[] = [];
  const orphaned: EntryLocation[] = [];
  const personal = personalUpdate(content, profile);
  if (personal !== null) {
    pending.push(personal);
  }
  const profileEntries = new Map(profile.entries.map((entry) => [entry.id, entry]));
  for (const { section, entry, source } of sourcedEntries(content)) {
    const location = { sectionId: section.id, entryId: entry.id };
    const profileEntry = profileEntries.get(source.profileEntryId);
    if (profileEntry?.kind !== ENTRY_KIND_OF_SECTION[section.kind]) {
      // Deleted from the profile (a kind mismatch can only mean a corrupt link).
      orphaned.push(location);
      continue;
    }
    const update = entryUpdate(content, location, { profileEntry, version: source.version });
    if (update !== null) {
      pending.push(update);
    }
  }
  return { pending, orphaned };
}

function personalUpdate(content: DocumentContent, profile: Profile): PendingUpdate | null {
  const { source } = content.personal;
  if (source === null || profile.personalVersion <= source.version) {
    return null;
  }
  const paths = personalInfoSchema.keyof().options.map((field) => ({
    scope: 'personal' as const,
    field,
  }));
  const fields = fieldUpdates(content, paths, profile.personal);
  return fields.length === 0
    ? null
    : { target: { scope: 'personal' }, version: profile.personalVersion, fields };
}

function entryUpdate(
  content: DocumentContent,
  location: EntryLocation,
  { profileEntry, version }: { profileEntry: ProfileEntry; version: number },
): PendingUpdate | null {
  if (profileEntry.version <= version) {
    return null;
  }
  const paths = Object.keys(profileEntry.data).map((field) => ({
    scope: 'entry' as const,
    ...location,
    field,
  }));
  const fields = fieldUpdates(content, paths, profileEntry.data);
  return fields.length === 0
    ? null
    : { target: { scope: 'entry', ...location }, version: profileEntry.version, fields };
}

/** The fields whose document value differs from the profile's. */
function fieldUpdates(
  content: DocumentContent,
  paths: readonly OverridablePath[],
  profileData: object,
): FieldChange[] {
  const incomingValues = new Map<string, unknown>(Object.entries(profileData));
  return paths.flatMap((path) => {
    const current = getField(content, path);
    const incoming = incomingValues.get(path.field);
    return isJsonEqual(current, incoming)
      ? []
      : [{ path, current, incoming, overridden: isOverridden(content, path) }];
  });
}

function sourcedEntries(content: DocumentContent) {
  return content.sections.flatMap((section) =>
    section.kind === 'summary'
      ? []
      : section.entries.flatMap((entry: DocumentEntry) =>
          entry.source === null ? [] : [{ section, entry, source: entry.source }],
        ),
  );
}
