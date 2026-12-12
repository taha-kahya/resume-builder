import { describe, expect, it } from 'vitest';

import type { DocumentContent } from '../model/document-content.ts';
import {
  aDocumentContent,
  aDocumentEntry,
  aDocumentPersonal,
  anEntrySection,
  anExperience,
  aPersonalInfo,
  aSkillGroup,
} from '../testing/index.ts';
import type { Finding } from './finding.ts';
import { RequiredFieldsHandler } from './required-fields-handler.ts';

function check(content: DocumentContent): readonly Finding[] {
  return new RequiredFieldsHandler().handle({ content, now: new Date('2026-06-15') });
}

describe('RequiredFieldsHandler', () => {
  it('finds nothing when every essential field is filled in', () => {
    expect(check(aDocumentContent())).toEqual([]);
  });

  it('reports a missing full name and email, treating whitespace as empty', () => {
    const content = aDocumentContent({
      personal: aDocumentPersonal({ data: aPersonalInfo({ fullName: '  ', email: '' }) }),
    });

    expect(check(content)).toEqual([
      {
        code: 'missing-field',
        severity: 'error',
        message: 'Full name is missing.',
        path: { scope: 'personal', field: 'fullName' },
      },
      expect.objectContaining({ message: 'Email is missing.' }),
    ]);
  });

  it('reports an entry field left empty, saying which entry and pointing at the field', () => {
    const complete = aDocumentEntry('experience');
    const incomplete = aDocumentEntry('experience', { data: anExperience({ position: '' }) });
    const section = anEntrySection('experience', { entries: [complete, incomplete] });

    expect(check(aDocumentContent({ sections: [section] }))).toEqual([
      {
        code: 'missing-field',
        severity: 'error',
        message: 'Experience, entry 2: Position is missing.',
        path: { scope: 'entry', sectionId: section.id, entryId: incomplete.id, field: 'position' },
      },
    ]);
  });

  it('treats an empty list as missing', () => {
    const section = anEntrySection('skills', {
      entries: [aDocumentEntry('skills', { data: aSkillGroup({ skills: [] }) })],
    });

    expect(check(aDocumentContent({ sections: [section] })).map((f) => f.message)).toEqual([
      'Skills, entry 1: Skills is missing.',
    ]);
  });

  it('names the section by its default title when the user cleared it', () => {
    const section = anEntrySection('experience', {
      title: '',
      entries: [aDocumentEntry('experience', { data: anExperience({ company: '' }) })],
    });

    expect(check(aDocumentContent({ sections: [section] })).map((f) => f.message)).toEqual([
      'Experience, entry 1: Company is missing.',
    ]);
  });

  it('ignores hidden sections, which are not printed', () => {
    const section = anEntrySection('experience', {
      visible: false,
      entries: [aDocumentEntry('experience', { data: anExperience({ position: '' }) })],
    });

    expect(check(aDocumentContent({ sections: [section] }))).toEqual([]);
  });
});
