import type { SectionKind } from '../model/document-content.ts';
import { column, row } from '../rendering/nodes.ts';
import type { ResolvedContent } from '../rendering/placeholders.ts';
import type { RenderNode } from '../rendering/render-tree.ts';
import type { LayoutStrategy } from './layout-strategy.ts';
import { buildContactBlock, buildNameBlock, buildSectionBlock } from './section-blocks.ts';

/** Sections short enough for the sidebar. */
const SIDEBAR_KINDS: ReadonlySet<SectionKind> = new Set(['skills']);

/** The sidebar's share of the width: one third. */
const SIDEBAR_RATIO = 1;
const MAIN_RATIO = 2;

/**
 * The name across the top; below it a tinted sidebar with contact details and
 * skills, and a main column with everything else, each in document order.
 */
export class TwoColumnLayout implements LayoutStrategy {
  readonly id = 'two-column';
  readonly displayName = 'Sidebar';
  readonly description = 'Contact details and skills in a sidebar, experience in the main column.';

  arrange({ personal, sections }: ResolvedContent): RenderNode[] {
    const sidebar = sections.filter((section) => SIDEBAR_KINDS.has(section.kind));
    const main = sections.filter((section) => !SIDEBAR_KINDS.has(section.kind));
    return [
      buildNameBlock(personal.data),
      row(
        [
          column([buildContactBlock(personal.data, 'column'), ...sidebar.map(buildSectionBlock)], {
            gap: 'lg',
            widthRatio: SIDEBAR_RATIO,
            tint: true,
          }),
          column(main.map(buildSectionBlock), { gap: 'lg', widthRatio: MAIN_RATIO }),
        ],
        { gap: 'lg' },
      ),
    ];
  }
}
