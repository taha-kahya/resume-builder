import { describe, expect, it } from 'vitest';

import { sectionIdSchema } from '../../model/ids.ts';
import {
  aDocumentContent,
  anEntrySection,
  aSummarySection,
  deepFreeze,
} from '../../testing/index.ts';
import { InvalidEditError, SectionNotFoundError } from '../errors.ts';
import { getEntrySection, moveSection, replaceSection, setSectionVisibility } from './sections.ts';

const summary = aSummarySection();
const experience = anEntrySection('experience');
const skills = anEntrySection('skills');
const content = deepFreeze(aDocumentContent({ sections: [summary, experience, skills] }));
const ids = (sections: readonly { id: string }[]) => sections.map((section) => section.id);

describe('moveSection', () => {
  it('moves a section down', () => {
    const result = moveSection(content, summary.id, 2);

    expect(ids(result.sections)).toEqual([experience.id, skills.id, summary.id]);
  });

  it('moves a section up', () => {
    const result = moveSection(content, skills.id, 0);

    expect(ids(result.sections)).toEqual([skills.id, summary.id, experience.id]);
  });

  it.each([-1, 3, 1.5])('rejects position %d', (toIndex) => {
    expect(() => moveSection(content, summary.id, toIndex)).toThrow(InvalidEditError);
  });

  it('throws for an unknown section', () => {
    const unknown = sectionIdSchema.parse('missing');

    expect(() => moveSection(content, unknown, 0)).toThrow(SectionNotFoundError);
  });
});

describe('setSectionVisibility', () => {
  it('hides a section without changing anything else', () => {
    const result = setSectionVisibility(content, skills.id, false);

    expect(result.sections[2]).toEqual({ ...skills, visible: false });
    expect(result.sections[0]).toBe(content.sections[0]);
  });
});

describe('replaceSection', () => {
  it('rejects an invalid section', () => {
    expect(() => replaceSection(content, skills.id, { ...skills, title: 42 })).toThrow(
      InvalidEditError,
    );
  });

  it('rejects a change of id', () => {
    const renamed = { ...skills, id: 'other' };

    expect(() => replaceSection(content, skills.id, renamed)).toThrow(InvalidEditError);
  });
});

describe('getEntrySection', () => {
  it('rejects the summary, which has no entries', () => {
    expect(() => getEntrySection(content, summary.id)).toThrow(InvalidEditError);
  });
});
