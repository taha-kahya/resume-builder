import { describe, expect, it } from 'vitest';

import {
  aDocumentContent,
  aDocumentEntry,
  anEntrySection,
  aSummarySection,
  deepFreeze,
} from '../../testing/index.ts';
import { InvalidEditError } from '../errors.ts';
import { getField, setField, type FieldPath } from './fields.ts';

const entry = aDocumentEntry('experience');
const experience = anEntrySection('experience', { entries: [entry] });
const summary = aSummarySection({ text: 'Old summary' });
const content = deepFreeze(aDocumentContent({ sections: [summary, experience] }));

const position: FieldPath = {
  scope: 'entry',
  sectionId: experience.id,
  entryId: entry.id,
  field: 'position',
};
const fullName: FieldPath = { scope: 'personal', field: 'fullName' };
const summaryText: FieldPath = { scope: 'section', sectionId: summary.id, field: 'text' };

describe('setField and getField', () => {
  it.each([
    ['an entry field', position, 'Staff Engineer'],
    ['a personal detail', fullName, 'Grace Hopper'],
    ['a section text', summaryText, 'New summary'],
    ['a section title', { ...summaryText, field: 'title' } as const, 'Profile'],
    ['a list field', { ...position, field: 'highlights' }, ['Led the migration']],
  ])('sets %s', (_, path, value) => {
    const result = setField(content, path, value);

    expect(getField(result, path)).toEqual(value);
    expect(getField(content, path)).not.toEqual(value);
  });

  it('rejects a value of the wrong type', () => {
    expect(() => setField(content, position, 42)).toThrow(InvalidEditError);
    expect(() => setField(content, fullName, null)).toThrow(InvalidEditError);
  });

  it.each<[string, FieldPath, string]>([
    ['email', { scope: 'personal', field: 'email' }, 'must be a valid email address'],
    ['URL', { scope: 'personal', field: 'links' }, 'must be a full web address'],
  ])('rejects an invalid %s, saying what is wrong', (_, path, problem) => {
    const value = path.field === 'links' ? [{ label: 'Site', url: 'example.com' }] : 'nope';

    expect(() => setField(content, path, value)).toThrow(
      expect.objectContaining({ problems: [expect.stringContaining(problem)] }),
    );
  });

  it('rejects an unknown entry field', () => {
    const salary = { ...position, field: 'salary' };

    expect(() => setField(content, salary, '100k')).toThrow(InvalidEditError);
    expect(() => getField(content, salary)).toThrow(InvalidEditError);
  });

  it('rejects text on a section that has entries instead', () => {
    const experienceText: FieldPath = { scope: 'section', sectionId: experience.id, field: 'text' };

    expect(() => setField(content, experienceText, 'x')).toThrow(InvalidEditError);
  });
});
