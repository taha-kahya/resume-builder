import { describe, expect, it } from 'vitest';

import type { DocumentContent, EntryOfKind } from '../model/document-content.ts';
import type { ProfileEntry } from '../model/profile.ts';
import {
  aDocumentContent,
  aDocumentEntry,
  aDocumentPersonal,
  anEntrySection,
  anExperience,
  aPersonalInfo,
  aProfile,
  aProfileEntry,
  aSummarySection,
} from '../testing/index.ts';
import { detectProfileUpdates } from './detect-profile-updates.ts';
import { preselectedFields } from './profile-updates.ts';

const copiedAt = 1;

/** A document holding one experience entry copied from `profileEntry` at version 1. */
function documentCopying(
  profileEntry: ProfileEntry,
  entry: Partial<EntryOfKind<'experience'>> = {},
) {
  const documentEntry = aDocumentEntry('experience', {
    source: { profileEntryId: profileEntry.id, version: copiedAt },
    ...entry,
  });
  const section = anEntrySection('experience', { entries: [documentEntry] });
  const content: DocumentContent = aDocumentContent({ sections: [aSummarySection(), section] });
  return { content, location: { sectionId: section.id, entryId: documentEntry.id } };
}

describe('detectProfileUpdates', () => {
  it('finds nothing when the document is up to date', () => {
    const profileEntry = aProfileEntry('EXPERIENCE');
    const { content } = documentCopying(profileEntry);

    const updates = detectProfileUpdates(content, aProfile({ entries: [profileEntry] }));

    expect(updates).toEqual({ pending: [], orphaned: [] });
  });

  it('lists the fields that changed in a newer profile entry', () => {
    const profileEntry = aProfileEntry('EXPERIENCE', {
      version: 3,
      data: anExperience({ position: 'Staff Engineer' }),
    });
    const { content, location } = documentCopying(profileEntry);

    const { pending } = detectProfileUpdates(content, aProfile({ entries: [profileEntry] }));

    expect(pending).toEqual([
      {
        target: { scope: 'entry', ...location },
        version: 3,
        fields: [
          {
            path: { scope: 'entry', ...location, field: 'position' },
            current: 'Backend Engineer',
            incoming: 'Staff Engineer',
            overridden: false,
          },
        ],
      },
    ]);
  });

  it('compares lists by value', () => {
    const profileEntry = aProfileEntry('EXPERIENCE', {
      version: 2,
      data: anExperience({ highlights: ['Cut API latency by 40%', 'Led the migration'] }),
    });
    const { content } = documentCopying(profileEntry);

    const [update] = detectProfileUpdates(content, aProfile({ entries: [profileEntry] })).pending;

    expect(update?.fields.map((field) => field.path.field)).toEqual(['highlights']);
  });

  it('marks fields edited in the document as overridden and leaves them unselected', () => {
    const profileEntry = aProfileEntry('EXPERIENCE', {
      version: 2,
      data: anExperience({ position: 'Staff Engineer', company: 'Acme Inc.' }),
    });
    const { content } = documentCopying(profileEntry, {
      data: anExperience({ position: 'Platform Engineer' }),
      overriddenFields: ['position'],
    });

    const [update] = detectProfileUpdates(content, aProfile({ entries: [profileEntry] })).pending;

    expect(update?.fields.map(({ path, overridden }) => [path.field, overridden])).toEqual([
      ['company', false],
      ['position', true],
    ]);
    expect(update && preselectedFields(update).map(({ path }) => path.field)).toEqual(['company']);
  });

  it('ignores a newer version whose values already match', () => {
    const profileEntry = aProfileEntry('EXPERIENCE', { version: 5, data: anExperience() });
    const { content } = documentCopying(profileEntry);

    expect(detectProfileUpdates(content, aProfile({ entries: [profileEntry] })).pending).toEqual(
      [],
    );
  });

  it('reports entries whose profile entry was deleted, without updates', () => {
    const { content, location } = documentCopying(aProfileEntry('EXPERIENCE'));

    expect(detectProfileUpdates(content, aProfile())).toEqual({
      pending: [],
      orphaned: [location],
    });
  });

  it('treats a link to an entry of another kind as orphaned', () => {
    const skills = aProfileEntry('SKILL_GROUP');
    const { content, location } = documentCopying(skills);

    expect(detectProfileUpdates(content, aProfile({ entries: [skills] })).orphaned).toEqual([
      location,
    ]);
  });

  it('skips entries that were not copied from the profile', () => {
    const content = aDocumentContent();

    expect(detectProfileUpdates(content, aProfile())).toEqual({ pending: [], orphaned: [] });
  });

  describe('personal details', () => {
    const copied = aDocumentPersonal({ source: { version: copiedAt } });

    it('lists changed details when the profile has a newer version', () => {
      const content = aDocumentContent({ personal: copied });
      const profile = aProfile({
        personalVersion: 2,
        personal: aPersonalInfo({ email: 'ada@new.example.com' }),
      });

      const { pending } = detectProfileUpdates(content, profile);

      expect(pending).toEqual([
        {
          target: { scope: 'personal' },
          version: 2,
          fields: [
            {
              path: { scope: 'personal', field: 'email' },
              current: 'ada@example.com',
              incoming: 'ada@new.example.com',
              overridden: false,
            },
          ],
        },
      ]);
    });

    it('ignores details that were not copied from the profile', () => {
      const content = aDocumentContent();
      const profile = aProfile({ personalVersion: 2, personal: aPersonalInfo({ fullName: 'A' }) });

      expect(detectProfileUpdates(content, profile).pending).toEqual([]);
    });
  });
});
