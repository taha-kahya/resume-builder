import { beforeEach, describe, expect, it } from '@jest/globals';
import { MAX_LINKS } from '@resume-builder/core';
import { anExperience, aPersonalInfo } from '@resume-builder/core/testing';

import { InMemoryProfileRepository } from '../../test/fakes/in-memory-profile.repository.ts';
import { ValidationError } from '../common/validation.error.ts';
import { JsonResumeService } from './json-resume.service.ts';
import { ProfileService } from './profile.service.ts';

const userId = 'user-1';

describe('JsonResumeService', () => {
  let profiles: ProfileService;
  let service: JsonResumeService;

  beforeEach(() => {
    const repository = new InMemoryProfileRepository();
    profiles = new ProfileService(repository);
    service = new JsonResumeService(repository);
  });

  it('appends imported entries after the existing ones of their kind', async () => {
    await profiles.addEntry(userId, { kind: 'EXPERIENCE', data: anExperience() });

    const { profile } = await service.import(userId, {
      work: [{ name: 'Initech', position: 'Engineer' }],
      skills: [{ name: 'Languages', keywords: ['Go'] }],
    });

    expect(profile.entries.map(({ kind, position }) => [kind, position])).toEqual([
      ['EXPERIENCE', 0],
      ['EXPERIENCE', 1],
      ['SKILL_GROUP', 0],
    ]);
    expect(profile.entries[1]?.data).toMatchObject({ company: 'Initech' });
  });

  it('fills in empty personal details only, and says what it skipped', async () => {
    await profiles.updatePersonal(userId, aPersonalInfo({ fullName: 'Ada King', headline: '' }));

    const result = await service.import(userId, {
      basics: { name: 'Ada Lovelace', label: 'Engineer', summary: 'Hi' },
      awards: [{ title: 'Prize' }],
    });

    expect(result.profile.personal).toMatchObject({ fullName: 'Ada King', headline: 'Engineer' });
    expect(result.profile.personalVersion).toBe(3);
    expect(result.skipped).toEqual(['basics.summary', 'awards']);
  });

  it('keeps the personal version when the file adds no personal details', async () => {
    await profiles.updatePersonal(userId, aPersonalInfo());

    const { profile } = await service.import(userId, { basics: { name: 'Someone else' } });

    expect(profile.personalVersion).toBe(2);
  });

  it('rejects an invalid file with every problem, changing nothing', async () => {
    const importing = service.import(userId, {
      work: [{ name: 'Acme', startDate: 'last spring' }],
      skills: [{ name: 42 }],
    });

    await expect(importing).rejects.toThrow(ValidationError);
    await expect(importing).rejects.toMatchObject({
      issues: [{ path: 'skills[0].name' }],
    });
    expect((await profiles.get(userId)).entries).toEqual([]);
  });

  it('rejects a file that would give the profile too many links', async () => {
    const link = (index: number) => ({
      label: 'Site',
      url: `https://example.com/${String(index)}`,
    });
    await profiles.updatePersonal(
      userId,
      aPersonalInfo({ links: Array.from({ length: MAX_LINKS }, (_, index) => link(index)) }),
    );

    await expect(
      service.import(userId, {
        basics: { profiles: [{ network: 'Blog', url: 'https://blog.example.com' }] },
        work: [{ name: 'Acme' }],
      }),
    ).rejects.toThrow(ValidationError);
    expect((await profiles.get(userId)).entries).toEqual([]);
  });

  it('exports what an import brings back', async () => {
    await profiles.updatePersonal(userId, aPersonalInfo());
    await profiles.addEntry(userId, { kind: 'EXPERIENCE', data: anExperience() });
    const exported = await service.export(userId);

    const other = await service.import('user-2', JSON.parse(JSON.stringify(exported)));

    expect(other.profile.personal).toEqual(aPersonalInfo());
    expect(other.profile.entries.map(({ data }) => data)).toEqual([anExperience()]);
  });
});
