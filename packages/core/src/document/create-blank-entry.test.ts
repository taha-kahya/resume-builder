import { describe, expect, it } from 'vitest';

import { DOCUMENT_ENTRY_SCHEMAS } from '../model/document-content.ts';
import { createBlankEntry } from './create-blank-entry.ts';

describe('createBlankEntry', () => {
  it.each(['education', 'experience', 'projects', 'skills'] as const)(
    'creates a valid, unlinked %s entry',
    (kind) => {
      const entry = createBlankEntry(kind, () => 'new-id');

      expect(DOCUMENT_ENTRY_SCHEMAS[kind].safeParse(entry).success).toBe(true);
      expect(entry).toMatchObject({ id: 'new-id', source: null, overriddenFields: [] });
    },
  );
});
