import { randomUUID } from 'node:crypto';

import {
  emptyPersonalInfo,
  profileEntrySchema,
  type NewProfileEntry,
  type PersonalDetails,
  type PersonalInfo,
  type Profile,
  type ProfileEntry,
} from '@resume-builder/core';

import { ProfileRepository, type ProfileImport } from '../../src/profile/profile.repository.ts';

interface StoredProfile {
  personal: PersonalInfo;
  personalVersion: number;
  entries: (ProfileEntry & { userId: string })[];
}

/** A ProfileRepository for unit tests: same contract, kept in memory, one profile per user. */
export class InMemoryProfileRepository extends ProfileRepository {
  private readonly profiles = new Map<string, StoredProfile>();

  findByUserId(userId: string): Promise<Profile> {
    const { personal, personalVersion, entries } = this.profileOf(userId);
    return Promise.resolve({ personal, personalVersion, entries: entries.map(withoutOwner) });
  }

  updatePersonal(userId: string, personal: PersonalInfo): Promise<PersonalDetails> {
    const profile = this.profileOf(userId);
    profile.personal = personal;
    profile.personalVersion += 1;
    return Promise.resolve({ personal, personalVersion: profile.personalVersion });
  }

  findEntry(userId: string, entryId: string): Promise<ProfileEntry | null> {
    const entry = this.profileOf(userId).entries.find((candidate) => candidate.id === entryId);
    return Promise.resolve(entry ? withoutOwner(entry) : null);
  }

  createEntry(userId: string, { kind, data }: NewProfileEntry): Promise<ProfileEntry> {
    const profile = this.profileOf(userId);
    const position = profile.entries.filter((entry) => entry.kind === kind).length;
    const entry = profileEntrySchema.parse({ id: randomUUID(), kind, data, version: 1, position });
    profile.entries.push({ ...entry, userId });
    return Promise.resolve(entry);
  }

  async updateEntryData(
    userId: string,
    entryId: string,
    data: ProfileEntry['data'],
  ): Promise<ProfileEntry | null> {
    const entry = await this.findEntry(userId, entryId);
    if (entry === null) {
      return null;
    }
    const updated = profileEntrySchema.parse({ ...entry, data, version: entry.version + 1 });
    const profile = this.profileOf(userId);
    profile.entries = profile.entries.map((stored) =>
      stored.id === entryId ? { ...updated, userId } : stored,
    );
    return updated;
  }

  setPositions(userId: string, ids: readonly string[]): Promise<void> {
    const profile = this.profileOf(userId);
    profile.entries = profile.entries.map((entry) => {
      const position = ids.indexOf(entry.id);
      return position === -1 ? entry : { ...entry, position };
    });
    return Promise.resolve();
  }

  async importProfile(userId: string, { personal, entries }: ProfileImport): Promise<void> {
    if (personal !== null) {
      await this.updatePersonal(userId, personal);
    }
    for (const entry of entries) {
      await this.createEntry(userId, entry);
    }
  }

  deleteEntry(userId: string, entryId: string): Promise<boolean> {
    const profile = this.profileOf(userId);
    const before = profile.entries.length;
    profile.entries = profile.entries.filter((entry) => entry.id !== entryId);
    return Promise.resolve(profile.entries.length < before);
  }

  private profileOf(userId: string): StoredProfile {
    let profile = this.profiles.get(userId);
    if (profile === undefined) {
      profile = { personal: emptyPersonalInfo(), personalVersion: 1, entries: [] };
      this.profiles.set(userId, profile);
    }
    return profile;
  }
}

function withoutOwner({ userId: _userId, ...entry }: ProfileEntry & { userId: string }) {
  return profileEntrySchema.parse(entry);
}
