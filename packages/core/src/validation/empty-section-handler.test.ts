import { describe, expect, it } from 'vitest';

import type { DocumentContent } from '../model/document-content.ts';
import { aDocumentContent, anEntrySection, aSummarySection } from '../testing/index.ts';
import { EmptySectionHandler } from './empty-section-handler.ts';
import type { Finding } from './finding.ts';

function check(content: DocumentContent): readonly Finding[] {
  return new EmptySectionHandler().handle({ content, now: new Date('2026-06-15') });
}

describe('EmptySectionHandler', () => {
  it('finds nothing when every visible section has content', () => {
    expect(check(aDocumentContent())).toEqual([]);
  });

  it('warns about a visible section without entries, pointing at its title', () => {
    const projects = anEntrySection('projects', { entries: [] });

    expect(check(aDocumentContent({ sections: [projects] }))).toEqual([
      {
        code: 'empty-section',
        severity: 'warning',
        message: 'Projects is shown but has no entries. Add one, or hide the section.',
        path: { scope: 'section', sectionId: projects.id, field: 'title' },
      },
    ]);
  });

  it('warns about a visible summary with only spaces, pointing at its text', () => {
    const summary = aSummarySection({ text: '  ' });

    expect(check(aDocumentContent({ sections: [summary] }))).toEqual([
      expect.objectContaining({
        message: 'Summary is shown but empty. Write it, or hide the section.',
        path: { scope: 'section', sectionId: summary.id, field: 'text' },
      }),
    ]);
  });

  it('ignores hidden sections', () => {
    const sections = [
      aSummarySection({ visible: false, text: '' }),
      anEntrySection('skills', { visible: false, entries: [] }),
    ];

    expect(check(aDocumentContent({ sections }))).toEqual([]);
  });
});
