import { Injectable } from '@nestjs/common';
import {
  personalInfoSchema,
  profileEntrySchema,
  type NewProfileEntry,
  type PersonalDetails,
  type PersonalInfo,
  type Profile,
  type ProfileEntry,
} from '@resume-builder/core';

import { NotFoundError } from '../common/domain-error.ts';
import type { ProfileEntry as ProfileEntryRow } from '../generated/prisma/client.ts';
import { Prisma } from '../generated/prisma/client.ts';
import { PrismaService } from '../prisma/prisma.service.ts';
import { ProfileRepository, type ProfileImport } from './profile.repository.ts';

/** Prisma's error code for "record to update or delete not found". */
const RECORD_NOT_FOUND = 'P2025';

@Injectable()
export class PrismaProfileRepository extends ProfileRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findByUserId(userId: string): Promise<Profile> {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
      include: { entries: { orderBy: [{ kind: 'asc' }, { position: 'asc' }] } },
    });
    if (profile === null) {
      throw new NotFoundError('Profile');
    }
    return {
      // Stored JSON is validated on the way out, so a bad row can't reach the client.
      personal: personalInfoSchema.parse(profile.personal),
      personalVersion: profile.personalVersion,
      entries: profile.entries.map(toProfileEntry),
    };
  }

  async updatePersonal(userId: string, personal: PersonalInfo): Promise<PersonalDetails> {
    const profile = await this.prisma.profile.update({
      where: { userId },
      data: { personal, personalVersion: { increment: 1 } },
      select: { personalVersion: true },
    });
    return { personal, personalVersion: profile.personalVersion };
  }

  async findEntry(userId: string, entryId: string): Promise<ProfileEntry | null> {
    const row = await this.prisma.profileEntry.findFirst({
      where: { id: entryId, profile: { userId } },
    });
    return row === null ? null : toProfileEntry(row);
  }

  createEntry(userId: string, { kind, data }: NewProfileEntry): Promise<ProfileEntry> {
    return this.prisma.$transaction(async (tx) => {
      const { id: profileId } = await tx.profile.findUniqueOrThrow({
        where: { userId },
        select: { id: true },
      });
      const position = await tx.profileEntry.count({ where: { profileId, kind } });
      const row = await tx.profileEntry.create({ data: { profileId, kind, data, position } });
      return toProfileEntry(row);
    });
  }

  async updateEntryData(
    userId: string,
    entryId: string,
    data: ProfileEntry['data'],
  ): Promise<ProfileEntry | null> {
    try {
      const row = await this.prisma.profileEntry.update({
        where: { id: entryId, profile: { userId } },
        data: { data, version: { increment: 1 } },
      });
      return toProfileEntry(row);
    } catch (error) {
      if (isRecordNotFound(error)) {
        return null;
      }
      throw error;
    }
  }

  async setPositions(userId: string, ids: readonly string[]): Promise<void> {
    await this.prisma.$transaction(
      ids.map((id, position) =>
        this.prisma.profileEntry.update({ where: { id, profile: { userId } }, data: { position } }),
      ),
    );
  }

  async importProfile(userId: string, { personal, entries }: ProfileImport): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      const { id: profileId } = await tx.profile.update({
        where: { userId },
        data: personal === null ? {} : { personal, personalVersion: { increment: 1 } },
        select: { id: true },
      });
      const counts = await tx.profileEntry.groupBy({
        by: ['kind'],
        where: { profileId },
        _count: { _all: true },
      });
      const nextPosition = new Map(counts.map(({ kind, _count }) => [kind, _count._all]));
      await tx.profileEntry.createMany({
        data: entries.map(({ kind, data }) => {
          const position = nextPosition.get(kind) ?? 0;
          nextPosition.set(kind, position + 1);
          return { profileId, kind, data, position };
        }),
      });
    });
  }

  deleteEntry(userId: string, entryId: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const entry = await tx.profileEntry.findFirst({
        where: { id: entryId, profile: { userId } },
        select: { profileId: true, kind: true, position: true },
      });
      if (entry === null) {
        return false;
      }
      await tx.profileEntry.delete({ where: { id: entryId } });
      await tx.profileEntry.updateMany({
        where: { profileId: entry.profileId, kind: entry.kind, position: { gt: entry.position } },
        data: { position: { decrement: 1 } },
      });
      return true;
    });
  }
}

function toProfileEntry({ id, kind, data, version, position }: ProfileEntryRow): ProfileEntry {
  return profileEntrySchema.parse({ id, kind, data, version, position });
}

function isRecordNotFound(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === RECORD_NOT_FOUND;
}
