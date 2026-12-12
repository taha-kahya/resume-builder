import { randomUUID } from 'node:crypto';

import { beforeEach, describe, expect, it } from '@jest/globals';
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
