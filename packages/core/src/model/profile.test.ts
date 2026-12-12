import { describe, expect, it } from 'vitest';

import { personalInfoSchema } from './personal.ts';
import {
  emptyProfileEntryData,
  newProfileEntrySchema,
  profileEntryDataPatchSchema,
  profileEntrySchema,
  profileSchema,
} from './profile.ts';
import { MAX_SHORT_TEXT } from './text.ts';

const emptyPersonal = { fullName: '', headline: '', email: '', phone: '', location: '', links: [] };

const experienceEntry = {
  id: 'entry-1',
  kind: 'EXPERIENCE',
  version: 1,
  position: 0,
  data: {
    company: 'Acme',
    position: 'Backend Engineer',
    location: 'Istanbul',
    period: { start: '2023-07', end: 'present' },
    highlights: ['Cut API latency by 40%'],
  },
};

describe('personalInfoSchema', () => {
  it('accepts empty details, so a new profile is valid', () => {
    expect(personalInfoSchema.safeParse(emptyPersonal).success).toBe(true);
  });

  it('rejects an invalid email and a non-http link', () => {
    const result = personalInfoSchema.safeParse({
      ...emptyPersonal,
      email: 'not-an-email',
      links: [{ label: 'Site', url: 'javascript:alert(1)' }],
    });

    expect(result.error?.issues.map((issue) => issue.path.join('.'))).toEqual([
      'email',
      'links.0.url',
    ]);
  });

  it('rejects text longer than the limit', () => {
    const result = personalInfoSchema.safeParse({
      ...emptyPersonal,
      fullName: 'x'.repeat(MAX_SHORT_TEXT + 1),
    });

    expect(result.success).toBe(false);
  });
});

describe('profileEntrySchema', () => {
  it('validates the data against the schema of its kind', () => {
    expect(profileEntrySchema.safeParse(experienceEntry).success).toBe(true);
    expect(profileEntrySchema.safeParse({ ...experienceEntry, kind: 'SKILL_GROUP' }).success).toBe(
      false,
    );
  });

  it('rejects an unknown kind', () => {
    expect(profileEntrySchema.safeParse({ ...experienceEntry, kind: 'AWARD' }).success).toBe(false);
  });

  it('requires versions to start at 1', () => {
    expect(profileEntrySchema.safeParse({ ...experienceEntry, version: 0 }).success).toBe(false);
  });
});

describe('profileSchema', () => {
  it('accepts a profile with personal details and entries', () => {
    const result = profileSchema.safeParse({
      personal: emptyPersonal,
      personalVersion: 1,
      entries: [experienceEntry],
    });

    expect(result.success).toBe(true);
  });
});

describe('profileEntryDataPatchSchema', () => {
  const patch = profileEntryDataPatchSchema('EXPERIENCE');

  it('accepts a subset of the fields', () => {
    expect(patch.safeParse({ position: 'Lead' }).success).toBe(true);
  });

  it('rejects unknown fields and invalid values', () => {
    expect(patch.safeParse({ salary: '100k' }).success).toBe(false);
    expect(patch.safeParse({ highlights: 'not a list' }).success).toBe(false);
  });
});

describe('newProfileEntrySchema', () => {
  it('checks the data against the kind', () => {
    const data = { name: 'Languages', skills: ['TypeScript'] };

    expect(newProfileEntrySchema.safeParse({ kind: 'SKILL_GROUP', data }).success).toBe(true);
    expect(newProfileEntrySchema.safeParse({ kind: 'PROJECT', data }).success).toBe(false);
  });
});

describe('emptyProfileEntryData', () => {
  it.each(['EDUCATION', 'EXPERIENCE', 'PROJECT', 'SKILL_GROUP'] as const)(
    'is valid data for %s',
    (kind) => {
      expect(
        newProfileEntrySchema.safeParse({ kind, data: emptyProfileEntryData(kind) }).success,
      ).toBe(true);
    },
  );
});
