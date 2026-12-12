import { randomUUID } from 'node:crypto';

import { beforeEach, describe, expect, it } from '@jest/globals';
import { profileEntryOrderSchema } from '@resume-builder/core';
import { anExperience, aPersonalInfo } from '@resume-builder/core/testing';

import { InMemoryProfileRepository } from '../../test/fakes/in-memory-profile.repository.ts';
import { NotFoundError } from '../common/domain-error.ts';
import { ValidationError } from '../common/validation.error.ts';
import { ProfileService } from './profile.service.ts';

const userId = 'user-1';

describe('ProfileService', () => {
  let service: ProfileService;

  beforeEach(() => {
    service = new ProfileService(new InMemoryProfileRepository());
  });

  const addExperience = () =>
    service.addEntry(userId, { kind: 'EXPERIENCE', data: anExperience() });

  describe('updatePersonal', () => {
    it('increments the version when the details change', async () => {
      const result = await service.updatePersonal(userId, aPersonalInfo());

      expect(result.personalVersion).toBe(2);
    });

    it('keeps the version when nothing changed', async () => {
      await service.updatePersonal(userId, aPersonalInfo());

      const result = await service.updatePersonal(userId, aPersonalInfo());

      expect(result.personalVersion).toBe(2);
    });
  });

  describe('updateEntry', () => {
    it('applies a partial update and increments the version', async () => {
      const entry = await addExperience();

      const updated = await service.updateEntry(userId, entry.id, { position: 'Staff Engineer' });

      expect(updated.data).toEqual({ ...entry.data, position: 'Staff Engineer' });
      expect(updated.version).toBe(2);
    });

    it('keeps the version when the update changes nothing', async () => {
      const entry = await addExperience();

      const updated = await service.updateEntry(userId, entry.id, {
        company: anExperience().company,
      });

      expect(updated.version).toBe(1);
    });

    it('rejects fields the entry kind does not have, listing them', async () => {
      const entry = await addExperience();

      await expect(service.updateEntry(userId, entry.id, { salary: '100k' })).rejects.toThrow(
        ValidationError,
      );
    });

    it('rejects an unknown entry', async () => {
      await expect(service.updateEntry(userId, randomUUID(), {})).rejects.toThrow(NotFoundError);
    });
  });

  describe('removeEntry', () => {
    it('rejects an unknown entry', async () => {
      await expect(service.removeEntry(userId, randomUUID())).rejects.toThrow(NotFoundError);
    });
  });
});

describe('ProfileService.reorderEntries', () => {
  let service: ProfileService;

  beforeEach(() => {
    service = new ProfileService(new InMemoryProfileRepository());
  });

  const addExperiences = async () => [
    await service.addEntry(userId, { kind: 'EXPERIENCE', data: anExperience() }),
    await service.addEntry(userId, { kind: 'EXPERIENCE', data: anExperience() }),
  ];

  it('moves entries to their index in the new order', async () => {
    const [first, second] = await addExperiences();

    const reordered = await service.reorderEntries(userId, {
      kind: 'EXPERIENCE',
      ids: [second!.id, first!.id],
    });

    expect(reordered.map((entry) => [entry.id, entry.position])).toEqual([
      [second!.id, 0],
      [first!.id, 1],
    ]);
    expect(reordered.map((entry) => entry.version)).toEqual([1, 1]);
  });

  it.each([
    ['an entry is missing', (ids: string[]) => ids.slice(1)],
    ['an entry appears twice', (ids: string[]) => [ids[0]!, ids[0]!]],
    ['an unknown id is included', (ids: string[]) => [...ids, randomUUID()]],
  ])('rejects the order when %s', async (_, change) => {
    const ids = (await addExperiences()).map((entry) => entry.id as string);

    const order = profileEntryOrderSchema.parse({ kind: 'EXPERIENCE', ids: change(ids) });

    await expect(service.reorderEntries(userId, order)).rejects.toThrow(ValidationError);
  });
});
