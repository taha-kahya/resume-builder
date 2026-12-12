import { describe, expect, it } from 'vitest';

import { documentContentSchema } from './document-content.ts';

const experienceEntry = {
  id: 'entry-1',
  data: {
    company: 'Acme',
    position: 'Backend Engineer',
    location: 'Istanbul',
    period: { start: '2023-07', end: 'present' },
    highlights: [],
  },
  source: { profileEntryId: 'profile-entry-1', version: 2 },
  overriddenFields: ['position'],
};

const validContent = {
  schemaVersion: 1,
  application: { company: 'Spotify', role: 'Backend Engineer', notes: '' },
  personal: {
    data: { fullName: 'Taha', headline: '', email: '', phone: '', location: '', links: [] },
    source: { version: 1 },
    overriddenFields: [],
  },
  sections: [
    { id: 'summary', kind: 'summary', title: 'Summary', visible: true, text: 'Hi' },
    {
      id: 'experience',
      kind: 'experience',
      title: 'Experience',
      visible: true,
      entries: [experienceEntry],
    },
  ],
  layout: { id: 'single-column' },
  theme: { fontFamily: 'inter', accentColor: '#2B4C7E', baseFontSize: 10.5, spacing: 'normal' },
};

function issuePaths(content: unknown): string[] {
  const result = documentContentSchema.safeParse(content);
  return result.error?.issues.map((issue) => issue.path.join('.')) ?? [];
}

describe('documentContentSchema', () => {
  it('accepts a valid document', () => {
    expect(issuePaths(validContent)).toEqual([]);
  });

  it('rejects an unknown schema version', () => {
    expect(issuePaths({ ...validContent, schemaVersion: 2 })).toEqual(['schemaVersion']);
  });

  it('rejects an unknown section kind', () => {
    const awards = { id: 'awards', kind: 'awards', title: 'Awards', visible: true, entries: [] };

    expect(issuePaths({ ...validContent, sections: [awards] })).toEqual(['sections.0.kind']);
  });

  it('only allows overriding fields that exist on the entry', () => {
    const entry = { ...experienceEntry, overriddenFields: ['salary'] };
    const section = { ...validContent.sections[1], entries: [entry] };

    expect(issuePaths({ ...validContent, sections: [section] })).toEqual([
      'sections.0.entries.0.overriddenFields.0',
    ]);
  });

  it('rejects duplicate section or entry ids', () => {
    const sameIdAsSection = { ...experienceEntry, id: 'summary' };
    const section = { ...validContent.sections[1], entries: [sameIdAsSection] };
    const result = documentContentSchema.safeParse({
      ...validContent,
      sections: [validContent.sections[0], section],
    });

    expect(result.error?.issues[0]?.message).toBe('duplicate id "summary"');
  });

  it.each([
    ['an invalid accent color', { accentColor: 'blue' }],
    ['a font that is not registered', { fontFamily: 'comic-sans' }],
    ['a font size out of range', { baseFontSize: 20 }],
    ['a font size off the half-point grid', { baseFontSize: 10.25 }],
  ])('rejects %s', (_, themeChange) => {
    const theme = { ...validContent.theme, ...themeChange };

    expect(issuePaths({ ...validContent, theme })).toHaveLength(1);
  });
});
