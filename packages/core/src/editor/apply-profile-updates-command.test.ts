import { describe, expect, it } from 'vitest';

import { InvalidEditError } from '../document/errors.ts';
import type { DocumentContent } from '../model/document-content.ts';
import { detectProfileUpdates } from '../profile-sync/detect-profile-updates.ts';
import {
  aDocumentContent,
  aDocumentEntry,
  aDocumentPersonal,
  anEntrySection,
  anExperience,
  aPersonalInfo,
  aProfile,
  aProfileEntry,
  deepFreeze,
} from '../testing/index.ts';
import { ApplyProfileUpdatesCommand } from './apply-profile-updates-command.ts';
import { CommandHistory } from './command-history.ts';

/*
 * A document copied at version 1, edited since (its position is overridden),
 * and a profile at version 2 with a new company, position and location.
 */
const profileEntry = aProfileEntry('EXPERIENCE', {
  version: 2,
  data: anExperience({ company: 'Acme Inc.', position: 'Staff Engineer', location: 'Remote' }),
});
const entry = aDocumentEntry('experience', {
  data: anExperience({ position: 'Platform Engineer' }),
  source: { profileEntryId: profileEntry.id, version: 1 },
  overriddenFields: ['position'],
});
const section = anEntrySection('experience', { entries: [entry] });
const location = { sectionId: section.id, entryId: entry.id };
const profile = aProfile({
  personalVersion: 4,
  personal: aPersonalInfo({ headline: 'Staff Engineer' }),
  entries: [profileEntry],
});
const content: DocumentContent = deepFreeze(
  aDocumentContent({
    personal: aDocumentPersonal({ source: { version: 3 } }),
    sections: [section],
  }),
);
const { pending } = detectProfileUpdates(content, profile);

const entryField = (field: string) => ({ scope: 'entry' as const, ...location, field });

function apply(selected: Parameters<typeof ApplyProfileUpdatesCommand.create>[1]['selected']) {
  const command = ApplyProfileUpdatesCommand.create(content, { updates: pending, selected });
  return CommandHistory.empty().execute(command, content);
}

function experienceOf(result: DocumentContent) {
  const [experience] = result.sections;
  if (experience?.kind !== 'experience' || experience.entries[0] === undefined) {
    throw new Error('expected the experience entry');
  }
  return experience.entries[0];
}

describe('ApplyProfileUpdatesCommand', () => {
  it('takes the selected fields from the profile and leaves the others', () => {
    const { content: result } = apply([entryField('company'), entryField('position')]);

    expect(experienceOf(result).data).toMatchObject({
      company: 'Acme Inc.',
      position: 'Staff Engineer',
      location: 'Istanbul',
    });
    expect(result.personal.data.headline).toBe('Software Engineer');
  });

  it('clears the override of an applied field', () => {
    const { content: result } = apply([entryField('position')]);

    expect(experienceOf(result).overriddenFields).toEqual([]);
  });

  it('brings every reviewed part up to the profile version, so nothing is offered again', () => {
    const { content: result } = apply([entryField('company')]);

    expect(experienceOf(result).source?.version).toBe(2);
    expect(result.personal.source?.version).toBe(4);
    expect(detectProfileUpdates(result, profile).pending).toEqual([]);
  });

  it('undoes values, overrides and versions in one step', () => {
    const applied = apply([{ scope: 'personal', field: 'headline' }, entryField('position')]);

    expect(applied.history.undoLabel).toBe('Apply profile updates');
    expect(applied.history.undo(applied.content).content).toEqual(content);
  });

  it('rejects a selected field that is not among the updates', () => {
    expect(() => apply([entryField('highlights')])).toThrow(InvalidEditError);
  });

  it('rejects an update for a part that was not copied from the profile', () => {
    const [update] = pending;
    const notCopied = aDocumentContent({ sections: [section] });

    expect(
      () =>
        update &&
        ApplyProfileUpdatesCommand.create(notCopied, {
          updates: [{ ...update, target: { scope: 'personal' } }],
          selected: [],
        }),
    ).toThrow(InvalidEditError);
  });
});
