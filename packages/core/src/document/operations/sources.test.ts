import { describe, expect, it } from 'vitest';

import { profileEntryIdSchema } from '../../model/ids.ts';
import {
  aDocumentContent,
  aDocumentEntry,
  aDocumentPersonal,
  anEntrySection,
} from '../../testing/index.ts';
import { InvalidEditError } from '../errors.ts';
import { setSourceVersion, sourceVersion } from './sources.ts';

const copied = aDocumentEntry('experience', {
  source: { profileEntryId: profileEntryIdSchema.parse('profile-entry-1'), version: 1 },
});
const section = anEntrySection('experience', { entries: [copied] });
const entryPart = { scope: 'entry' as const, sectionId: section.id, entryId: copied.id };

describe('source versions', () => {
  it('reads and sets the version of a copied entry', () => {
    const content = aDocumentContent({ sections: [section] });

    const updated = setSourceVersion(content, entryPart, 3);

    expect(sourceVersion(content, entryPart)).toBe(1);
    expect(sourceVersion(updated, entryPart)).toBe(3);
  });

  it('reads and sets the version of copied personal details', () => {
    const content = aDocumentContent({ personal: aDocumentPersonal({ source: { version: 2 } }) });

    const updated = setSourceVersion(content, { scope: 'personal' }, 5);

    expect(updated.personal.source).toEqual({ version: 5 });
  });

  it('has no version for a part typed in the document, and refuses to set one', () => {
    const content = aDocumentContent();

    expect(sourceVersion(content, { scope: 'personal' })).toBeNull();
    expect(() => setSourceVersion(content, { scope: 'personal' }, 2)).toThrow(InvalidEditError);
  });
});
