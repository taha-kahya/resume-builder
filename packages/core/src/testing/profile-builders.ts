import type { Education, Experience, Project, SkillGroup } from '../model/entries.ts';
import { profileEntryIdSchema } from '../model/ids.ts';
import type { PersonalInfo } from '../model/personal.ts';
import type { Profile, ProfileEntry, ProfileEntryKind } from '../model/profile.ts';
import { uniqueId } from './ids.ts';

/*
 * Builders return valid data with sensible defaults; pass only what a test cares about.
 */

export function aPersonalInfo(overrides: Partial<PersonalInfo> = {}): PersonalInfo {
  return {
    fullName: 'Ada Lovelace',
    headline: 'Software Engineer',
    email: 'ada@example.com',
    phone: '+90 555 000 00 00',
    location: 'Istanbul, Türkiye',
    links: [{ label: 'GitHub', url: 'https://github.com/ada' }],
    ...overrides,
  };
}

export function anEducation(overrides: Partial<Education> = {}): Education {
  return {
    institution: 'Sabancı University',
    degree: 'BSc',
    field: 'Computer Science',
    period: { start: null, end: null },
    gpa: '',
    highlights: [],
    ...overrides,
  };
}

export function anExperience(overrides: Partial<Experience> = {}): Experience {
  return {
    company: 'Acme',
    position: 'Backend Engineer',
    location: 'Istanbul',
    period: { start: null, end: null },
    highlights: ['Cut API latency by 40%'],
    ...overrides,
  };
}

export function aProject(overrides: Partial<Project> = {}): Project {
  return {
    name: 'Resume Builder',
    role: 'Author',
    url: '',
    period: { start: null, end: null },
    description: 'A CV builder.',
    highlights: [],
    technologies: ['TypeScript'],
    ...overrides,
  };
}

export function aSkillGroup(overrides: Partial<SkillGroup> = {}): SkillGroup {
  return { name: 'Languages', skills: ['TypeScript', 'Java'], ...overrides };
}

const PROFILE_ENTRY_DATA = {
  EDUCATION: anEducation,
  EXPERIENCE: anExperience,
  PROJECT: aProject,
  SKILL_GROUP: aSkillGroup,
} satisfies { [K in ProfileEntryKind]: () => ProfileEntryOfKind<K>['data'] };

type ProfileEntryOfKind<K extends ProfileEntryKind> = Extract<ProfileEntry, { kind: K }>;

/** A profile entry of the given kind, at version 1, with default data. */
export function aProfileEntry<K extends ProfileEntryKind>(
  kind: K,
  overrides: Partial<Omit<ProfileEntryOfKind<K>, 'kind'>> = {},
): ProfileEntryOfKind<K> {
  const entry = {
    id: profileEntryIdSchema.parse(uniqueId('profile-entry')),
    kind,
    data: PROFILE_ENTRY_DATA[kind](),
    version: 1,
    position: 0,
    ...overrides,
  };
  // TypeScript can't relate `kind` to the data picked for it; the lookup table above can.
  return entry as ProfileEntryOfKind<K>;
}

export function aProfile(overrides: Partial<Profile> = {}): Profile {
  return { personal: aPersonalInfo(), personalVersion: 1, entries: [], ...overrides };
}
