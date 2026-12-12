import { describe, expect, it } from 'vitest';

import { MAX_SHORT_TEXT } from '../model/text.ts';
import { aDocumentContent, aDocumentPersonal, aPersonalInfo } from '../testing/index.ts';
import { validateDocument } from './validation-chain.ts';

const now = new Date('2026-06-15');

describe('validateDocument', () => {
  it('finds nothing in a complete document', () => {
    expect(validateDocument(aDocumentContent(), now)).toEqual([]);
  });

  it('runs the content checks on a well-formed document', () => {
    const content = aDocumentContent({
      personal: aDocumentPersonal({ data: aPersonalInfo({ fullName: '' }) }),
    });

    expect(validateDocument(content, now).map((finding) => finding.code)).toEqual([
      'missing-field',
    ]);
  });

  it('reports only schema problems when the document is malformed', () => {
    const content = aDocumentContent({
      personal: aDocumentPersonal({
        data: aPersonalInfo({ fullName: '', headline: 'x'.repeat(MAX_SHORT_TEXT + 1) }),
      }),
    });

    expect(validateDocument(content, now).map((finding) => finding.code)).toEqual([
      'invalid-document',
    ]);
  });
});
