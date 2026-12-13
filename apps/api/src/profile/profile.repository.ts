import type {
  NewProfileEntry,
  PersonalDetails,
  PersonalInfo,
  Profile,
  ProfileEntry,
} from '@resume-builder/core';

export interface ProfileImport {
  /** The new personal details, or null to keep them. */
  personal: PersonalInfo | null;
  entries: readonly NewProfileEntry[];
}

/**
 * Storage for profiles and their entries. Every method is scoped by userId:
 * another user's entry behaves exactly like a missing one.
 */
export abstract class ProfileRepository {
  /** Entries are ordered by kind, then position. */
  abstract findByUserId(userId: string): Promise<Profile>;
  /** Replaces the personal details and increments personalVersion. */
  abstract updatePersonal(userId: string, personal: PersonalInfo): Promise<PersonalDetails>;
  abstract findEntry(userId: string, entryId: string): Promise<ProfileEntry | null>;
  /** Appends the entry after the others of its kind, at version 1. */
  abstract createEntry(userId: string, entry: NewProfileEntry): Promise<ProfileEntry>;
  /** Replaces the entry's data and increments its version. Null if not found. */
  abstract updateEntryData(
    userId: string,
    entryId: string,
    data: ProfileEntry['data'],
  ): Promise<ProfileEntry | null>;
  /** Sets the positions of the given entries to their index in `ids`. */
  abstract setPositions(userId: string, ids: readonly string[]): Promise<void>;
  /**
   * Appends the entries after the others of their kind and, when given, replaces the
   * personal details (incrementing personalVersion). All of it happens, or none.
   */
  abstract importProfile(userId: string, changes: ProfileImport): Promise<void>;
  /** Deletes the entry and closes the gap in positions. False if not found. */
  abstract deleteEntry(userId: string, entryId: string): Promise<boolean>;
}
