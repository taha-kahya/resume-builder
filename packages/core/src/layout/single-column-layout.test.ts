import { describe, expect, it } from 'vitest';

import {
  aDocumentContent,
  aDocumentPersonal,
  anEntrySection,
  aPersonalInfo,
  aSummarySection,
  textsOf,
} from '../testing/index.ts';
import { createRenderPipeline } from './default-layouts.ts';

describe('SingleColumnLayout', () => {
  const summary = aSummarySection({ title: 'Summary', text: 'Hello.' });
  const experience = anEntrySection('experience', { title: 'Experience' });
  const content = aDocumentContent({
    layout: { id: 'single-column' },
    personal: aDocumentPersonal({
      data: aPersonalInfo({
        fullName: 'Ada Lovelace',
        headline: 'Engineer',
        email: 'ada@example.com',
      }),
    }),
    sections: [experience, summary],
  });

  it('puts the name and contact details first, then the sections in document order', () => {
    const { body } = createRenderPipeline().render(content);

    expect(body.map((node) => node.type === 'column' && node.sectionId)).toEqual([
      undefined,
      experience.id,
      summary.id,
    ]);
    const [header] = body;
    expect(header && textsOf(header).slice(0, 3)).toEqual([
      'Ada Lovelace',
      'Engineer',
      'ada@example.com',
    ]);
  });

  it('has no side-by-side columns', () => {
    const { body } = createRenderPipeline().render(content);

    expect(body.some((node) => node.type === 'column' && node.widthRatio !== undefined)).toBe(
      false,
    );
  });

  it('leaves out hidden sections', () => {
    const { body } = createRenderPipeline().render({
      ...content,
      sections: [{ ...summary, visible: false }, experience],
    });

    expect(body.flatMap(textsOf)).not.toContain('Hello.');
  });
});
