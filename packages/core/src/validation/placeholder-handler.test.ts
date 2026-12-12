import { describe, expect, it } from 'vitest';

import type { DocumentContent } from '../model/document-content.ts';
import {
  aDocumentContent,
  aDocumentEntry,
  aDocumentPersonal,
  anEntrySection,
  anExperience,
  aPersonalInfo,
  aSummarySection,
} from '../testing/index.ts';
import type { Finding } from './finding.ts';
import { PlaceholderHandler } from './placeholder-handler.ts';

const noApplication = { company: '', role: '', notes: '' };

function check(content: DocumentContent): readonly Finding[] {
  return new PlaceholderHandler().handle({ content, now: new Date('2026-06-15') });
}

describe('PlaceholderHandler', () => {
  it('accepts placeholders whose application value is set', () => {
    const content = aDocumentContent({
      application: { company: 'Spotify', role: 'Backend Engineer', notes: '' },
      sections: [aSummarySection({ text: 'I want to join {{ company }} as a {{role}}.' })],
    });

    expect(check(content)).toEqual([]);
  });

  it('reports a known placeholder with no value, pointing at the text using it', () => {
    const summary = aSummarySection({ text: 'Excited about {{company}}.' });

    expect(check(aDocumentContent({ application: noApplication, sections: [summary] }))).toEqual([
      {
        code: 'unresolved-placeholder',
        severity: 'error',
        message: 'Summary: {{company}} has no value. Set the target company.',
        path: { scope: 'section', sectionId: summary.id, field: 'text' },
      },
    ]);
  });

  it('treats a value of only spaces as no value', () => {
    const content = aDocumentContent({
      application: { company: '   ', role: '', notes: '' },
      sections: [aSummarySection({ title: 'Why {{company}}' })],
    });

    expect(check(content).map((finding) => finding.code)).toEqual(['unresolved-placeholder']);
  });

  it('reports an unknown placeholder even when the application is filled in', () => {
    const content = aDocumentContent({
      application: { company: 'Spotify', role: 'Engineer', notes: '' },
      personal: aDocumentPersonal({ data: aPersonalInfo({ headline: 'Asking {{salary}}' }) }),
    });

    expect(check(content)).toEqual([
      {
        code: 'unknown-placeholder',
        severity: 'error',
        message:
          'Personal details: {{salary}} is not a known placeholder. Use {{company}} or {{role}}.',
        path: { scope: 'personal', field: 'headline' },
      },
    ]);
  });

  it('checks every entry field, including lists, once per placeholder and field', () => {
    const entry = aDocumentEntry('experience', {
      data: anExperience({ highlights: ['Built {{role}} tools', 'Led {{role}} hiring'] }),
    });
    const section = anEntrySection('experience', { entries: [entry] });

    expect(check(aDocumentContent({ application: noApplication, sections: [section] }))).toEqual([
      expect.objectContaining({
        message: 'Experience, entry 1: {{role}} has no value. Set the target role.',
        path: { scope: 'entry', sectionId: section.id, entryId: entry.id, field: 'highlights' },
      }),
    ]);
  });

  it('ignores hidden sections, which are not printed', () => {
    const summary = aSummarySection({ visible: false, text: 'At {{company}}' });

    expect(check(aDocumentContent({ application: noApplication, sections: [summary] }))).toEqual(
      [],
    );
  });
});
