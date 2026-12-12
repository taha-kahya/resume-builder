import { describe, expect, it } from 'vitest';

import {
  aDocumentContent,
  aDocumentEntry,
  aDocumentPersonal,
  anEntrySection,
  anExperience,
  aPersonalInfo,
  aSummarySection,
  deepFreeze,
} from '../testing/index.ts';
import { findPlaceholders, resolvePlaceholders } from './placeholders.ts';

const application = { company: 'Spotify', role: 'Backend Intern', notes: 'Apply by Friday' };

describe('findPlaceholders', () => {
  it('finds every placeholder, with or without spaces, known or not', () => {
    expect(findPlaceholders('Hi {{company}}, {{ role }} and {{salary}}')).toEqual([
      { raw: '{{company}}', key: 'company' },
      { raw: '{{ role }}', key: 'role' },
      { raw: '{{salary}}', key: 'salary' },
    ]);
  });

  it('ignores single braces', () => {
    expect(findPlaceholders('{company} {{}}')).toEqual([]);
  });
});

describe('resolvePlaceholders', () => {
  const summary = aSummarySection({
    title: 'Why {{company}}',
    text: 'I want to join {{ company }} as {{role}}.',
  });
  const entry = aDocumentEntry('experience', {
    data: anExperience({ position: '{{role}}', highlights: ['Built tools like {{company}} uses'] }),
  });
  const content = deepFreeze(
    aDocumentContent({
      application,
      personal: aDocumentPersonal({ data: aPersonalInfo({ headline: 'Aspiring {{role}}' }) }),
      sections: [summary, anEntrySection('experience', { title: 'Experience', entries: [entry] })],
    }),
  );

  it('replaces placeholders in the summary, titles, personal details and entries', () => {
    const resolved = resolvePlaceholders(content);

    expect(resolved.personal.data.headline).toBe('Aspiring Backend Intern');
    expect(resolved.sections[0]).toMatchObject({
      title: 'Why Spotify',
      text: 'I want to join Spotify as Backend Intern.',
    });
    expect(resolved.sections[1]).toMatchObject({
      entries: [
        { data: { position: 'Backend Intern', highlights: ['Built tools like Spotify uses'] } },
      ],
    });
  });

  it('leaves unknown keys and keys without a value as written', () => {
    const resolved = resolvePlaceholders({
      ...content,
      application: { company: '', role: 'Dev', notes: '' },
      sections: [aSummarySection({ text: '{{company}} {{salary}} {{role}}' })],
    });

    expect(resolved.sections[0]).toMatchObject({ text: '{{company}} {{salary}} Dev' });
  });

  it('keeps ids, provenance and everything but text untouched', () => {
    const resolved = resolvePlaceholders(content);

    expect(resolved.sections.map((section) => section.id)).toEqual(
      content.sections.map((section) => section.id),
    );
    expect(resolved.application).toEqual(application);
    expect(resolved.theme).toEqual(content.theme);
  });
});
