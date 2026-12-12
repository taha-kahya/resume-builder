import { describe, expect, it } from 'vitest';

import { entryIdSchema, sectionIdSchema, type EntryId, type SectionId } from './ids.ts';

describe('ids', () => {
  it('are plain strings at runtime', () => {
    expect(sectionIdSchema.parse('section-1')).toBe('section-1');
  });

  it('must not be empty', () => {
    expect(entryIdSchema.safeParse('').success).toBe(false);
  });

  it('cannot be mixed up at compile time', () => {
    const sectionId: SectionId = sectionIdSchema.parse('a');
    // @ts-expect-error A SectionId is not an EntryId.
    const entryId: EntryId = sectionId;

    expect(entryId).toBe('a');
  });
});
