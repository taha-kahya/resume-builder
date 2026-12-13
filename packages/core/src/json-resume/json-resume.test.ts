import { describe, expect, it } from 'vitest';

import { dateRangeSchema } from '../model/dates.ts';
import { emptyPersonalInfo } from '../model/personal.ts';
import type { NewProfileEntry, Profile } from '../model/profile.ts';
import {
  anEducation,
  anExperience,
  aPersonalInfo,
  aProfile,
  aProfileEntry,
  aProject,
  aSkillGroup,
} from '../testing/index.ts';
import { toJsonResume } from './export-json-resume.ts';
import { parseJsonResume, type JsonResumeImport } from './import-json-resume.ts';

function imported(input: unknown): JsonResumeImport {
  const result = parseJsonResume(input);
  if (!result.success) {
    throw new Error(`expected a valid file: ${JSON.stringify(result.problems)}`);
  }
  return result.data;
}

function problemsOf(input: unknown) {
  const result = parseJsonResume(input);
  if (result.success) {
    throw new Error('expected problems');
  }
  return result.problems;
}

describe('parseJsonResume', () => {
  it('maps basics to personal details', () => {
    const { personal } = imported({
      basics: {
        name: 'Ada Lovelace',
        label: 'Engineer',
        email: 'ada@example.com',
        phone: '+44 20 0000 0000',
        url: 'https://ada.dev',
        location: { city: 'London', region: 'England', address: '12 Street' },
        profiles: [
          { network: 'GitHub', username: 'ada', url: 'https://github.com/ada' },
          { network: 'Twitter', username: 'ada' },
        ],
      },
    });

    expect(personal).toEqual({
      fullName: 'Ada Lovelace',
      headline: 'Engineer',
      email: 'ada@example.com',
      phone: '+44 20 0000 0000',
      location: 'London, England',
      links: [
        { label: 'Website', url: 'https://ada.dev' },
        { label: 'GitHub', url: 'https://github.com/ada' },
      ],
    });
  });

  it('maps each section to entries of its kind', () => {
    const { entries } = imported({
      work: [
        {
          name: 'Acme',
          position: 'Engineer',
          location: 'Remote',
          startDate: '2021-03-15',
          endDate: '2023',
          highlights: ['Shipped'],
        },
      ],
      education: [
        { institution: 'Sabancı', studyType: 'BSc', area: 'CS', score: '3.6', courses: ['OS'] },
      ],
      projects: [
        { name: 'CV', roles: ['Author', 'Designer'], keywords: ['TS'], startDate: '2026-09' },
      ],
      skills: [{ name: 'Languages', level: 'Expert', keywords: ['Go'] }],
    });

    expect(entries).toEqual<NewProfileEntry[]>([
      {
        kind: 'EXPERIENCE',
        data: anExperience({
          company: 'Acme',
          position: 'Engineer',
          location: 'Remote',
          period: dateRangeSchema.parse({ start: '2021-03', end: '2023-01' }),
          highlights: ['Shipped'],
        }),
      },
      {
        kind: 'EDUCATION',
        data: anEducation({
          institution: 'Sabancı',
          degree: 'BSc',
          field: 'CS',
          gpa: '3.6',
          highlights: ['OS'],
        }),
      },
      {
        kind: 'PROJECT',
        data: aProject({
          name: 'CV',
          role: 'Author, Designer',
          url: '',
          description: '',
          technologies: ['TS'],
          period: dateRangeSchema.parse({ start: '2026-09', end: 'present' }),
        }),
      },
      { kind: 'SKILL_GROUP', data: aSkillGroup({ name: 'Languages', skills: ['Go'] }) },
    ]);
  });

  it('accepts an empty file', () => {
    expect(imported({})).toEqual({ personal: emptyPersonalInfo(), entries: [], skipped: [] });
  });

  it('lists what the profile has no place for', () => {
    const { skipped } = imported({
      $schema: 'https://example.com/schema.json',
      meta: { version: 'v1' },
      basics: { name: 'Ada', summary: 'Engineer who likes clean code.' },
      work: [
        { name: 'Acme', summary: 'Payments' },
        { name: 'Initech', summary: 'Reports' },
      ],
      skills: [{ name: 'Go', level: 'Expert' }],
      awards: [{ title: 'Best paper' }],
      languages: [],
    });

    expect(skipped).toEqual(['basics.summary', 'work[].summary', 'skills[].level', 'awards']);
  });

  it('rejects a file that is not a JSON Resume object', () => {
    expect(problemsOf([]).map(({ path }) => path)).toEqual(['(file)']);
    expect(problemsOf({ work: [{ name: 42 }] }).map(({ path }) => path)).toEqual(['work[0].name']);
  });

  it('reports every problem with its path in the file, importing nothing', () => {
    const problems = problemsOf({
      basics: { email: 'not an email' },
      work: [{ name: 'Acme' }, { name: 'x'.repeat(201), startDate: 'last spring' }],
      education: [{ institution: 'Sabancı', endDate: '2026-13' }],
    });

    expect(problems.map(({ path }) => path)).toEqual([
      'basics.email',
      'work[1].name',
      'work[1].startDate',
      'education[0].endDate',
    ]);
  });
});

describe('toJsonResume', () => {
  const profile: Profile = aProfile({
    personal: aPersonalInfo({ location: 'Istanbul, Türkiye' }),
    entries: [
      aProfileEntry('EXPERIENCE', {
        position: 1,
        data: anExperience({ company: 'Initech', period: { start: null, end: null } }),
      }),
      aProfileEntry('EXPERIENCE', {
        position: 0,
        data: anExperience({
          period: dateRangeSchema.parse({ start: '2024-09', end: 'present' }),
        }),
      }),
      aProfileEntry('EDUCATION', { data: anEducation({ gpa: '3.62' }) }),
      aProfileEntry('PROJECT', { data: aProject({ role: 'Author' }) }),
      aProfileEntry('SKILL_GROUP', { data: aSkillGroup() }),
    ],
  });

  it('writes the profile in profile order, leaving out empty fields', () => {
    const resume = toJsonResume(profile);

    expect(resume.basics).toEqual({
      name: 'Ada Lovelace',
      label: 'Software Engineer',
      email: 'ada@example.com',
      phone: '+90 555 000 00 00',
      location: { city: 'Istanbul', region: 'Türkiye' },
      profiles: [{ network: 'GitHub', url: 'https://github.com/ada' }],
    });
    expect(resume.work).toEqual([
      {
        name: 'Acme',
        position: 'Backend Engineer',
        location: 'Istanbul',
        startDate: '2024-09',
        highlights: ['Cut API latency by 40%'],
      },
      {
        name: 'Initech',
        position: 'Backend Engineer',
        location: 'Istanbul',
        highlights: ['Cut API latency by 40%'],
      },
    ]);
    expect(resume.projects?.[0]?.roles).toEqual(['Author']);
  });

  it('round-trips: importing the export into an empty profile gives the same profile', () => {
    const { personal, entries } = imported(JSON.parse(JSON.stringify(toJsonResume(profile))));

    const byPosition = [...profile.entries].sort(
      (a, b) => a.kind.localeCompare(b.kind) || a.position - b.position,
    );
    expect(personal).toEqual(profile.personal);
    expect([...entries].sort((a, b) => a.kind.localeCompare(b.kind))).toEqual(
      byPosition.map(({ kind, data }) => ({ kind, data })),
    );
  });
});
