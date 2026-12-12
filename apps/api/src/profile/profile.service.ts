import { isDeepStrictEqual } from 'node:util';

import { Injectable } from '@nestjs/common';
import {
  PROFILE_ENTRY_DATA_SCHEMAS,
  profileEntryDataPatchSchema,
  type NewProfileEntry,
  type PersonalDetails,
  type PersonalInfo,
  type Profile,
  type ProfileEntry,
  type ProfileEntryOrder,
} from '@resume-builder/core';

import { NotFoundError } from '../common/domain-error.ts';
import { ValidationError } from '../common/validation.error.ts';
import { ProfileRepository } from './profile.repository.ts';

const ENTRY = 'Profile entry';

/**
 * The user's profile: personal details and reusable entries.
 * Versions only increase when something actually changes, since documents
 * compare them to offer profile updates.
 */
@Injectable()
export class ProfileService {
  constructor(private readonly profiles: ProfileRepository) {}

  get(userId: string): Promise<Profile> {
    return this.profiles.findByUserId(userId);
  }

  async updatePersonal(userId: string, personal: PersonalInfo): Promise<PersonalDetails> {
    const current = await this.profiles.findByUserId(userId);
    if (isDeepStrictEqual(current.personal, personal)) {
      return { personal: current.personal, personalVersion: current.personalVersion };
    }
    return this.profiles.updatePersonal(userId, personal);
  }

  addEntry(userId: string, entry: NewProfileEntry): Promise<ProfileEntry> {
    return this.profiles.createEntry(userId, entry);
  }

  /** Applies a partial update, validated against the entry's kind. */
  async updateEntry(userId: string, entryId: string, patch: unknown): Promise<ProfileEntry> {
    const entry = await this.profiles.findEntry(userId, entryId);
    if (entry === null) {
      throw new NotFoundError(ENTRY);
    }
    const changes = profileEntryDataPatchSchema(entry.kind).safeParse(patch);
    if (!changes.success) {
      throw ValidationError.fromZod(changes.error);
    }
    const data = PROFILE_ENTRY_DATA_SCHEMAS[entry.kind].parse({ ...entry.data, ...changes.data });
    if (isDeepStrictEqual(data, entry.data)) {
      return entry;
    }
    const updated = await this.profiles.updateEntryData(userId, entryId, data);
    if (updated === null) {
      throw new NotFoundError(ENTRY);
    }
    return updated;
  }

  /**
   * Reorders the entries of one kind. `ids` must list exactly those entries, so a
   * client working from an outdated list can't drop or duplicate any.
   */
  async reorderEntries(userId: string, { kind, ids }: ProfileEntryOrder): Promise<ProfileEntry[]> {
    const { entries } = await this.profiles.findByUserId(userId);
    const ofKind = entries.filter((entry) => entry.kind === kind);
    if (
      !isPermutation(
        ids,
        ofKind.map((entry) => entry.id),
      )
    ) {
      throw new ValidationError([
        { path: 'ids', message: `must list each ${kind} entry exactly once` },
      ]);
    }
    await this.profiles.setPositions(userId, ids);
    return ofKind
      .map((entry) => ({ ...entry, position: ids.indexOf(entry.id) }))
      .sort((a, b) => a.position - b.position);
  }

  async removeEntry(userId: string, entryId: string): Promise<void> {
    if (!(await this.profiles.deleteEntry(userId, entryId))) {
      throw new NotFoundError(ENTRY);
    }
  }
}

function isPermutation(ids: readonly string[], expected: readonly string[]): boolean {
  const unique = new Set(ids);
  return (
    unique.size === ids.length &&
    ids.length === expected.length &&
    expected.every((id) => unique.has(id))
  );
}
