import { describe, expect, it } from 'vitest';

import { emptyPersonalInfo } from '../model/personal.ts';
import { aPersonalInfo } from '../testing/index.ts';
import { fillPersonalInfo } from './fill-personal-info.ts';

describe('fillPersonalInfo', () => {
  it('fills an empty profile with the imported details', () => {
    const imported = aPersonalInfo();

    expect(fillPersonalInfo(emptyPersonalInfo(), imported)).toEqual(imported);
  });

  it('never overwrites a filled-in field', () => {
    const current = aPersonalInfo({ fullName: 'Ada King', headline: '' });
    const imported = aPersonalInfo({ fullName: 'Ada Lovelace', headline: 'Engineer' });

    expect(fillPersonalInfo(current, imported)).toMatchObject({
      fullName: 'Ada King',
      headline: 'Engineer',
    });
  });

  it('adds links with new URLs after the current ones', () => {
    const current = aPersonalInfo({ links: [{ label: 'Code', url: 'https://github.com/ada' }] });
    const imported = aPersonalInfo({
      links: [
        { label: 'GitHub', url: 'https://github.com/ada' },
        { label: 'Blog', url: 'https://ada.dev' },
      ],
    });

    expect(fillPersonalInfo(current, imported).links).toEqual([
      { label: 'Code', url: 'https://github.com/ada' },
      { label: 'Blog', url: 'https://ada.dev' },
    ]);
  });
});
