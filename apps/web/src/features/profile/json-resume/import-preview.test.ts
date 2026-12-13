import { MAX_LINKS } from '@resume-builder/core';
import { aPersonalInfo, aProfile } from '@resume-builder/core/testing';
import { describe, expect, it } from 'vitest';

import { isEmptyImport, previewImport } from './import-preview.ts';

const json = (value: unknown) => JSON.stringify(value);

describe('previewImport', () => {
  it('says when the text is not JSON', () => {
    expect(previewImport('{ nope', aProfile())).toEqual({ status: 'not-json' });
  });

  it('lists the problems of an invalid file', () => {
    const preview = previewImport(json({ work: [{ startDate: 'soon' }] }), aProfile());

    expect(preview).toMatchObject({
      status: 'invalid',
      problems: [{ path: 'work[0].startDate' }],
    });
  });

  it('counts entries per kind, in profile order, and the details it fills in', () => {
    const profile = aProfile({ personal: aPersonalInfo({ headline: '', links: [] }) });
    const file = {
      basics: { name: 'Someone else', label: 'Engineer', url: 'https://ada.dev' },
      skills: [{ name: 'Go' }],
      work: [{ name: 'Acme' }, { name: 'Initech' }],
      awards: [{ title: 'Prize' }],
    };

    expect(previewImport(json(file), profile)).toEqual({
      status: 'ready',
      file,
      entryCounts: [
        { kind: 'EXPERIENCE', count: 2 },
        { kind: 'SKILL_GROUP', count: 1 },
      ],
      filledFields: ['headline'],
      addedLinks: 1,
      skipped: ['awards'],
    });
  });

  it('rejects a file that would give the profile too many links', () => {
    const links = Array.from({ length: MAX_LINKS }, (_, index) => ({
      label: 'Site',
      url: `https://example.com/${String(index)}`,
    }));
    const profile = aProfile({ personal: aPersonalInfo({ links }) });

    const preview = previewImport(json({ basics: { url: 'https://ada.dev' } }), profile);

    expect(preview).toMatchObject({ status: 'invalid', problems: [{ path: 'basics.profiles' }] });
  });

  it('knows when a file adds nothing', () => {
    const preview = previewImport(json({ basics: { name: 'Ada' } }), aProfile());

    expect(preview.status === 'ready' && isEmptyImport(preview)).toBe(true);
  });
});
