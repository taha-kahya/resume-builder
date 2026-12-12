import { describe, expect, it } from 'vitest';

import { documentContentSchema } from '../model/document-content.ts';
import { profileSchema } from '../model/profile.ts';
import {
  aDocumentContent,
  aDocumentEntry,
  anEntrySection,
  aProfile,
  aProfileEntry,
  aSummarySection,
} from './index.ts';

describe('test data builders', () => {
  it('build a valid document with every section kind', () => {
    const content = aDocumentContent({
      sections: [
        aSummarySection(),
        anEntrySection('education'),
        anEntrySection('experience'),
        anEntrySection('projects'),
        anEntrySection('skills'),
      ],
    });

    expect(documentContentSchema.safeParse(content).error).toBeUndefined();
  });

  it('build a valid profile with every entry kind', () => {
    const profile = aProfile({
      entries: [
        aProfileEntry('EDUCATION'),
        aProfileEntry('EXPERIENCE'),
        aProfileEntry('PROJECT'),
        aProfileEntry('SKILL_GROUP'),
      ],
    });

    expect(profileSchema.safeParse(profile).error).toBeUndefined();
  });

  it('give every built section and entry a unique id', () => {
    const ids = [anEntrySection('skills'), aSummarySection()].map((section) => section.id);
    const entryIds = [aDocumentEntry('skills'), aDocumentEntry('skills')].map((entry) => entry.id);

    expect(new Set([...ids, ...entryIds]).size).toBe(4);
  });

  it('apply overrides', () => {
    const entry = aDocumentEntry('experience', { overriddenFields: ['position'] });

    expect(entry.overriddenFields).toEqual(['position']);
    expect(entry.data.company).toBe('Acme');
  });
});
