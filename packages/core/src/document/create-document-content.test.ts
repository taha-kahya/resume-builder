import { describe, expect, it } from 'vitest';

import { documentContentSchema } from '../model/document-content.ts';
import {
  anExperience,
  aPersonalInfo,
  aProfile,
  aProfileEntry,
  aSkillGroup,
} from '../testing/index.ts';
import {
  createDocumentContent,
  DEFAULT_THEME,
  UnknownProfileEntryError,
} from './create-document-content.ts';

const noContext = { company: '', role: '', notes: '' };

function sequentialIds() {
  let next = 0;
  return () => `id-${String(++next)}`;
}

describe('createDocumentContent', () => {
  const lead = aProfileEntry('EXPERIENCE', {
    position: 1,
    version: 3,
    data: anExperience({ position: 'Lead' }),
  });
  const intern = aProfileEntry('EXPERIENCE', {
    position: 0,
    data: anExperience({ position: 'Intern' }),
  });
  const skills = aProfileEntry('SKILL_GROUP', { data: aSkillGroup() });
  const profile = aProfile({
    personal: aPersonalInfo({ fullName: 'Grace Hopper' }),
    personalVersion: 4,
    entries: [lead, intern, skills],
  });

  it('copies the personal details with their source version', () => {
    const content = createDocumentContent(
      profile,
      {
        layout: 'two-column',
        profileEntryIds: [],
        application: noContext,
      },
      sequentialIds(),
    );

    expect(content.personal).toEqual({
      data: profile.personal,
      source: { version: 4 },
      overriddenFields: [],
    });
    expect(content.layout).toEqual({ id: 'two-column' });
    expect(content.theme).toEqual(DEFAULT_THEME);
  });

  it('creates a summary and every entry section, in CV order, even when empty', () => {
    const content = createDocumentContent(
      profile,
      {
        layout: 'single-column',
        profileEntryIds: [],
        application: noContext,
      },
      sequentialIds(),
    );

    expect(content.sections.map((section) => [section.kind, section.title])).toEqual([
      ['summary', 'Summary'],
      ['experience', 'Experience'],
      ['education', 'Education'],
      ['projects', 'Projects'],
      ['skills', 'Skills'],
    ]);
  });

  it('copies only the selected entries, in profile order, linked to their source', () => {
    const content = createDocumentContent(
      profile,
      { layout: 'single-column', profileEntryIds: [lead.id, intern.id], application: noContext },
      sequentialIds(),
    );

    const experience = content.sections.find((section) => section.kind === 'experience');
    expect(experience).toMatchObject({
      entries: [
        {
          data: intern.data,
          source: { profileEntryId: intern.id, version: 1 },
          overriddenFields: [],
        },
        { data: lead.data, source: { profileEntryId: lead.id, version: 3 }, overriddenFields: [] },
      ],
    });
    expect(content.sections.find((section) => section.kind === 'skills')).toMatchObject({
      entries: [],
    });
  });

  it('gives every section and entry a new, unique id', () => {
    const content = createDocumentContent(
      profile,
      {
        layout: 'single-column',
        profileEntryIds: [lead.id, skills.id],
        application: noContext,
      },
      sequentialIds(),
    );

    expect(documentContentSchema.safeParse(content).success).toBe(true);
  });

  it('keeps the application context', () => {
    const application = { company: 'Spotify', role: 'Backend Intern', notes: 'Remote' };

    const content = createDocumentContent(
      profile,
      {
        layout: 'single-column',
        profileEntryIds: [],
        application,
      },
      sequentialIds(),
    );

    expect(content.application).toEqual(application);
  });

  it('rejects entries that are not in the profile', () => {
    const create = () =>
      createDocumentContent(
        profile,
        {
          layout: 'single-column',
          profileEntryIds: ['someone-elses-entry'],
          application: noContext,
        },
        sequentialIds(),
      );

    expect(create).toThrow(UnknownProfileEntryError);
  });
});
