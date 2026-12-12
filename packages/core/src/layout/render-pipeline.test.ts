import { describe, expect, it } from 'vitest';

import type { LayoutId } from '../model/document-content.ts';
import type { ResolvedContent } from '../rendering/placeholders.ts';
import type { RenderNode } from '../rendering/render-tree.ts';
import { aDocumentContent, anEntrySection, aSummarySection, aTheme } from '../testing/index.ts';
import { LayoutRegistry, UnknownLayoutError } from './layout-registry.ts';
import type { LayoutStrategy } from './layout-strategy.ts';
import { RenderPipeline } from './render-pipeline.ts';

/** A layout that lists the titles of the sections it was given. */
class TitlesLayout implements LayoutStrategy {
  readonly displayName = 'Titles';
  readonly description = 'For tests';
  received: ResolvedContent | undefined;

  constructor(readonly id: LayoutId) {}

  arrange(content: ResolvedContent): RenderNode[] {
    this.received = content;
    return content.sections.map((section) => ({ type: 'heading', level: 2, text: section.title }));
  }
}

describe('LayoutRegistry', () => {
  it('finds layouts by id and lists them in registration order', () => {
    const single = new TitlesLayout('single-column');
    const two = new TitlesLayout('two-column');
    const registry = new LayoutRegistry().register(single).register(two);

    expect(registry.get('two-column')).toBe(two);
    expect(registry.list()).toEqual([single, two]);
  });

  it('names the missing layout in its error', () => {
    expect(() => new LayoutRegistry().get('two-column')).toThrow(
      new UnknownLayoutError('two-column'),
    );
  });

  it('refuses two layouts with the same id', () => {
    const registry = new LayoutRegistry().register(new TitlesLayout('single-column'));

    expect(() => registry.register(new TitlesLayout('single-column'))).toThrow(/already/);
  });
});

describe('RenderPipeline', () => {
  const content = aDocumentContent({
    application: { company: 'Spotify', role: '', notes: '' },
    layout: { id: 'two-column' },
    theme: aTheme({ accentColor: '#112233' }),
    sections: [
      aSummarySection({ title: 'About {{company}}', text: 'Hello' }),
      anEntrySection('experience', { title: 'Hidden', visible: false }),
      anEntrySection('skills', { title: 'Empty', entries: [] }),
      aSummarySection({ title: 'Blank summary', text: '  ' }),
      anEntrySection('projects', { title: 'Projects' }),
    ],
  });

  it("delegates to the document's layout and wraps its output in an A4 tree", () => {
    const layout = new TitlesLayout('two-column');
    const pipeline = new RenderPipeline(
      new LayoutRegistry().register(new TitlesLayout('single-column')).register(layout),
    );

    const tree = pipeline.render(content);

    expect(tree.pageSize).toBe('A4');
    expect(tree.theme).toEqual(content.theme);
    expect(tree.body).toEqual([
      { type: 'heading', level: 2, text: 'About Spotify' },
      { type: 'heading', level: 2, text: 'Projects' },
    ]);
  });

  it('gives the layout resolved content without hidden or empty sections', () => {
    const layout = new TitlesLayout('two-column');
    new RenderPipeline(new LayoutRegistry().register(layout)).render(content);

    expect(layout.received?.sections.map((section) => section.title)).toEqual([
      'About Spotify',
      'Projects',
    ]);
  });
});
