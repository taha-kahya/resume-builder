import { column } from '../rendering/nodes.ts';
import type { ResolvedContent } from '../rendering/placeholders.ts';
import type { RenderNode } from '../rendering/render-tree.ts';
import type { LayoutStrategy } from './layout-strategy.ts';
import { buildContactBlock, buildNameBlock, buildSectionBlock } from './section-blocks.ts';

/** Name and contact line on top, then every section in document order. */
export class SingleColumnLayout implements LayoutStrategy {
  readonly id = 'single-column';
  readonly displayName = 'Classic';
  readonly description =
    'One column, top to bottom. Reads well everywhere, including applicant tracking systems.';

  arrange({ personal, sections }: ResolvedContent): RenderNode[] {
    return [
      column([buildNameBlock(personal.data), buildContactBlock(personal.data, 'row')], {
        gap: 'sm',
      }),
      ...sections.map(buildSectionBlock),
    ];
  }
}
