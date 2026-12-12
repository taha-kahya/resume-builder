import { describe, expect, it } from 'vitest';

import type { ColumnNode, RenderNode } from '../rendering/render-tree.ts';
import {
  aDocumentContent,
  aDocumentPersonal,
  anEntrySection,
  aPersonalInfo,
  aSummarySection,
  textsOf,
} from '../testing/index.ts';
import { createRenderPipeline } from './default-layouts.ts';

const sectionIdsIn = (node: RenderNode | undefined) =>
  node?.type === 'column'
    ? node.children.map((child) => child.type === 'column' && child.sectionId)
    : [];

describe('TwoColumnLayout', () => {
  const summary = aSummarySection({ title: 'Summary', text: 'Hello.' });
  const skills = anEntrySection('skills', { title: 'Skills' });
  const experience = anEntrySection('experience', { title: 'Experience' });
  const content = aDocumentContent({
    layout: { id: 'two-column' },
    personal: aDocumentPersonal({
      data: aPersonalInfo({ fullName: 'Ada Lovelace', email: 'ada@example.com' }),
    }),
    sections: [summary, skills, experience],
  });

  const render = () => {
    const { body } = createRenderPipeline().render(content);
    const [name, columns] = body;
    const [sidebar, main] = columns?.type === 'row' ? (columns.children as ColumnNode[]) : [];
    return { name, sidebar, main };
  };

  it('puts the name across the top', () => {
    const { name } = render();

    expect(name && textsOf(name)[0]).toBe('Ada Lovelace');
  });

  it('puts contact details and skills in a tinted, one-third sidebar', () => {
    const { sidebar } = render();

    expect(sidebar).toMatchObject({ tint: true, widthRatio: 1 });
    expect(sidebar && textsOf(sidebar)).toContain('ada@example.com');
    expect(sectionIdsIn(sidebar)).toEqual([undefined, skills.id]);
  });

  it('puts everything else in the main column, in document order', () => {
    const { main } = render();

    expect(main).toMatchObject({ widthRatio: 2 });
    expect(sectionIdsIn(main)).toEqual([summary.id, experience.id]);
  });

  it('keeps all content when switching from the single-column layout', () => {
    const pipeline = createRenderPipeline();
    const texts = (id: 'single-column' | 'two-column') =>
      pipeline
        .render({ ...content, layout: { id } })
        .body.flatMap(textsOf)
        .sort();

    expect(texts('two-column')).toEqual(texts('single-column'));
  });
});
