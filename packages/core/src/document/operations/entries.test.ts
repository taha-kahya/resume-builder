import { describe, expect, it } from 'vitest';

import { entryIdSchema } from '../../model/ids.ts';
import {
  aDocumentContent,
  aDocumentEntry,
  anEntrySection,
  aSummarySection,
  deepFreeze,
} from '../../testing/index.ts';
import { EntryNotFoundError, InvalidEditError } from '../errors.ts';
import { getEntry, insertEntry, removeEntry, replaceEntry } from './entries.ts';
import { getEntrySection } from './sections.ts';

const first = aDocumentEntry('experience');
const second = aDocumentEntry('experience');
const section = anEntrySection('experience', { entries: [first, second] });
const summary = aSummarySection();
const content = deepFreeze(aDocumentContent({ sections: [summary, section] }));
const entryIds = (result: typeof content) =>
  getEntrySection(result, section.id).entries.map((entry) => entry.id);

describe('insertEntry', () => {
  it('inserts at the given position', () => {
    const added = aDocumentEntry('experience');
    const result = insertEntry(content, { sectionId: section.id, entry: added, index: 1 });

    expect(entryIds(result)).toEqual([first.id, added.id, second.id]);
  });

  it('can append after the last entry', () => {
    const added = aDocumentEntry('experience');
    const result = insertEntry(content, { sectionId: section.id, entry: added, index: 2 });

    expect(entryIds(result)).toEqual([first.id, second.id, added.id]);
  });

  it('rejects an entry of another kind', () => {
    const skill = aDocumentEntry('skills');

    expect(() => insertEntry(content, { sectionId: section.id, entry: skill, index: 0 })).toThrow(
      InvalidEditError,
    );
  });

  it('rejects a position past the end', () => {
    const added = aDocumentEntry('experience');

    expect(() => insertEntry(content, { sectionId: section.id, entry: added, index: 3 })).toThrow(
      InvalidEditError,
    );
  });

  it('rejects inserting into the summary', () => {
    const added = aDocumentEntry('experience');

    expect(() => insertEntry(content, { sectionId: summary.id, entry: added, index: 0 })).toThrow(
      InvalidEditError,
    );
  });
});

describe('removeEntry', () => {
  it('removes the entry', () => {
    const result = removeEntry(content, { sectionId: section.id, entryId: first.id });

    expect(entryIds(result)).toEqual([second.id]);
  });

  it('throws for an unknown entry', () => {
    const entryId = entryIdSchema.parse('missing');

    expect(() => removeEntry(content, { sectionId: section.id, entryId })).toThrow(
      EntryNotFoundError,
    );
  });
});

describe('replaceEntry', () => {
  const location = { sectionId: section.id, entryId: first.id };

  it('replaces the entry with a valid candidate', () => {
    const candidate = { ...first, data: { ...first.data, company: 'Globex' } };
    const result = replaceEntry(content, location, candidate);

    expect(getEntry(result, location)).toEqual(candidate);
  });

  it('rejects a change of id', () => {
    expect(() => replaceEntry(content, location, second)).toThrow(InvalidEditError);
  });
});
