import { describe, expect, it } from 'vitest';

import type { DocumentContent } from '../model/document-content.ts';
import { profileEntryIdSchema } from '../model/ids.ts';
import { MAX_SHORT_TEXT } from '../model/text.ts';
import {
  aDocumentContent,
  aDocumentEntry,
  anEntrySection,
  anExperience,
  aSummarySection,
  deepFreeze,
  sequentialIds,
} from '../testing/index.ts';
import { ResumeDocument } from './resume-document.ts';

const linked = aDocumentEntry('experience', {
  data: anExperience({ highlights: ['Cut API latency by 40%'] }),
  source: { profileEntryId: profileEntryIdSchema.parse('profile-entry-1'), version: 3 },
  overriddenFields: ['position'],
});
const content = deepFreeze(
  aDocumentContent({
    application: { company: 'Spotify', role: 'Backend Intern', notes: 'Remote' },
    sections: [aSummarySection(), anEntrySection('experience', { entries: [linked] })],
    layout: { id: 'two-column' },
  }),
);

const original = () =>
  ResumeDocument.fromRecord({ id: 'doc-1', title: 'Backend CV', content }, sequentialIds('new'));

/** Every section and entry id in a document. */
function idsIn({ sections }: DocumentContent): string[] {
  return sections.flatMap((section) =>
    section.kind === 'summary'
      ? [section.id]
      : [section.id, ...section.entries.map((entry) => entry.id)],
  );
}

/** The content with every id blanked, to compare everything else. */
function withoutIds(value: DocumentContent): DocumentContent {
  return JSON.parse(JSON.stringify(value), (key, field: unknown) =>
    key === 'id' ? '' : field,
  ) as DocumentContent;
}

describe('ResumeDocument.clone', () => {
  it('copies everything but the identity, and names the copy', () => {
    const copy = original().clone();

    expect(copy.title).toBe('Copy of Backend CV');
    expect(withoutIds(copy.content)).toEqual(withoutIds(content));
    // Links to the profile stay, so the copy receives profile updates too.
    expect(copy.content.sections[1]).toMatchObject({
      entries: [{ source: linked.source, overriddenFields: ['position'] }],
    });
  });

  it('gives the document, its sections and its entries new, unique ids', () => {
    const copy = original().clone();

    expect(copy.id).not.toBe('doc-1');
    expect(idsIn(copy.content)).toEqual(['new-1', 'new-2', 'new-3']);
    expect(copy.id).toBe('new-4');
  });

  it('is independent of the original, down to nested lists', () => {
    const source = original();
    const copy = source.clone();

    const [, experience] = copy.content.sections;
    if (experience?.kind !== 'experience') {
      throw new Error('expected the experience section');
    }
    experience.entries[0]?.data.highlights.push('Added in the copy');

    expect(source.content).toEqual(content);
    expect(Object.isFrozen(copy.content)).toBe(false);
  });

  it('keeps the title within the length limit', () => {
    const long = ResumeDocument.fromRecord(
      { id: 'doc-1', title: 'x'.repeat(MAX_SHORT_TEXT), content },
      sequentialIds(),
    );

    const { title } = long.clone();

    expect(title).toHaveLength(MAX_SHORT_TEXT);
    expect(title.endsWith('…')).toBe(true);
  });

  it('can be cloned again, each copy with ids of its own', () => {
    const copy = original().clone().clone();

    expect(copy.title).toBe('Copy of Copy of Backend CV');
    expect(new Set(idsIn(copy.content)).size).toBe(3);
  });
});
