import { beforeEach, describe, expect, it } from '@jest/globals';
import {
  newDocumentSchema,
  PRESENT,
  yearMonthSchema,
  type NewDocument,
} from '@resume-builder/core';
import { anExperience, aPersonalInfo } from '@resume-builder/core/testing';

import { FixedClock } from '../../test/fakes/fixed-clock.ts';
import { InMemoryDocumentsRepository } from '../../test/fakes/in-memory-documents.repository.ts';
import { InMemoryProfileRepository } from '../../test/fakes/in-memory-profile.repository.ts';
import { NotFoundError } from '../common/domain-error.ts';
import { ValidationError } from '../common/validation.error.ts';
import { ProfileService } from '../profile/profile.service.ts';
import { DocumentsService } from './documents.service.ts';
import { StaleWriteError } from './stale-write.error.ts';

const userId = 'user-1';
const otherUserId = 'user-2';
const month = (value: string) => yearMonthSchema.parse(value);

describe('DocumentsService', () => {
  let profile: ProfileService;
  let service: DocumentsService;

  beforeEach(() => {
    profile = new ProfileService(new InMemoryProfileRepository());
    service = new DocumentsService(
      new InMemoryDocumentsRepository(),
      profile,
      new FixedClock(new Date('2026-06-15T12:00:00Z')),
    );
  });

  const create = (request: NewDocument, owner = userId) =>
    service.create(owner, newDocumentSchema.parse(request));

  describe('create', () => {
    it('copies the profile into a new document at version 1', async () => {
      await profile.updatePersonal(userId, aPersonalInfo({ fullName: 'Grace Hopper' }));
      const entry = await profile.addEntry(userId, { kind: 'EXPERIENCE', data: anExperience() });

      const document = await create({ title: 'Backend CV', profileEntryIds: [entry.id] });

      expect(document).toMatchObject({ title: 'Backend CV', version: 1 });
      expect(document.content.personal.data.fullName).toBe('Grace Hopper');
      expect(document.content.sections).toContainEqual(
        expect.objectContaining({
          kind: 'experience',
          entries: [expect.objectContaining({ source: { profileEntryId: entry.id, version: 1 } })],
        }),
      );
    });

    it('rejects profile entries the user does not have', async () => {
      const foreign = await profile.addEntry(otherUserId, {
        kind: 'EXPERIENCE',
        data: anExperience(),
      });

      await expect(create({ title: 'CV', profileEntryIds: [foreign.id] })).rejects.toThrow(
        ValidationError,
      );
    });
  });

  describe('save', () => {
    it('stores the new content and increments the version', async () => {
      const document = await create({ title: 'CV' });

      const saved = await service.save(userId, document.id, {
        title: 'Renamed',
        content: document.content,
        version: 1,
      });

      expect(saved).toMatchObject({ title: 'Renamed', version: 2 });
      await expect(service.get(userId, document.id)).resolves.toEqual(saved);
    });

    it('rejects a save based on an older version', async () => {
      const document = await create({ title: 'CV' });
      const save = { title: 'CV', content: document.content, version: 1 };
      await service.save(userId, document.id, save);

      await expect(service.save(userId, document.id, save)).rejects.toThrow(StaleWriteError);
    });

    it("treats another user's document as missing", async () => {
      const document = await create({ title: 'CV' }, otherUserId);

      await expect(
        service.save(userId, document.id, { title: 'Mine', content: document.content, version: 1 }),
      ).rejects.toThrow(NotFoundError);
    });
  });

  it('lists the most recently changed documents first', async () => {
    const older = await create({
      title: 'Older',
      application: { company: 'Acme', role: 'Intern', notes: '' },
    });
    await create({ title: 'Newer' });
    await service.save(userId, older.id, { title: 'Older', content: older.content, version: 1 });

    const list = await service.list(userId);

    expect(list.map((summary) => summary.title)).toEqual(['Older', 'Newer']);
    expect(list[0]?.application).toEqual({ company: 'Acme', role: 'Intern' });
  });

  describe('duplicate', () => {
    it('saves a copy with a new identity and its own ids', async () => {
      const entry = await profile.addEntry(userId, { kind: 'EXPERIENCE', data: anExperience() });
      const document = await create({
        title: 'Backend CV',
        profileEntryIds: [entry.id],
        application: { company: 'Spotify', role: 'Intern', notes: '' },
      });

      const copy = await service.duplicate(userId, document.id);

      expect(copy).toMatchObject({ title: 'Copy of Backend CV', version: 1 });
      expect(copy.id).not.toBe(document.id);
      expect(copy.content.application).toEqual(document.content.application);
      expect(copy.content.sections.map((section) => section.id)).not.toContain(
        document.content.sections[0]?.id,
      );
      await expect(service.get(userId, copy.id)).resolves.toEqual(copy);
      await expect(service.get(userId, document.id)).resolves.toEqual(document);
    });

    it("treats another user's document as missing", async () => {
      const document = await create({ title: 'CV' }, otherUserId);

      await expect(service.duplicate(userId, document.id)).rejects.toThrow(NotFoundError);
    });
  });

  describe('validate', () => {
    it('runs the validation chain on the stored document', async () => {
      await profile.updatePersonal(userId, aPersonalInfo({ email: '' }));
      const document = await create({ title: 'CV' });

      const { findings } = await service.validate(userId, document.id);

      expect(findings).toContainEqual(
        expect.objectContaining({
          code: 'missing-field',
          path: { scope: 'personal', field: 'email' },
        }),
      );
    });

    it('uses the clock for date checks', async () => {
      const entry = await profile.addEntry(userId, {
        kind: 'EXPERIENCE',
        data: anExperience({ period: { start: month('2026-07'), end: PRESENT } }),
      });
      const document = await create({ title: 'CV', profileEntryIds: [entry.id] });

      const { findings } = await service.validate(userId, document.id);

      expect(findings.map((finding) => finding.code)).toContain('future-date');
    });

    it("treats another user's document as missing", async () => {
      const document = await create({ title: 'CV' }, otherUserId);

      await expect(service.validate(userId, document.id)).rejects.toThrow(NotFoundError);
    });
  });

  it('deletes a document', async () => {
    const document = await create({ title: 'CV' });

    await service.delete(userId, document.id);

    await expect(service.get(userId, document.id)).rejects.toThrow(NotFoundError);
    await expect(service.delete(userId, document.id)).rejects.toThrow(NotFoundError);
  });
});
