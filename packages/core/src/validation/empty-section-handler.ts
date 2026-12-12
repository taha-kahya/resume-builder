import type { Section } from '../model/document-content.ts';
import type { Finding } from './finding.ts';
import { sectionName, visibleSections } from './printed-content.ts';
import { ValidationHandler, type ValidationContext } from './validation-handler.ts';

/**
 * Warns about visible sections with nothing in them: they print a heading
 * over a blank space. The fix is to fill them in or hide them.
 */
export class EmptySectionHandler extends ValidationHandler {
  protected check({ content }: ValidationContext): readonly Finding[] {
    return visibleSections(content).filter(isEmpty).map(toFinding);
  }
}

function isEmpty(section: Section): boolean {
  return section.kind === 'summary' ? section.text.trim() === '' : section.entries.length === 0;
}

function toFinding(section: Section): Finding {
  const name = sectionName(section);
  return {
    code: 'empty-section',
    severity: 'warning',
    message:
      section.kind === 'summary'
        ? `${name} is shown but empty. Write it, or hide the section.`
        : `${name} is shown but has no entries. Add one, or hide the section.`,
    // The summary's text is where it gets filled in; other sections are reached by their title.
    path: {
      scope: 'section',
      sectionId: section.id,
      field: section.kind === 'summary' ? 'text' : 'title',
    },
  };
}
