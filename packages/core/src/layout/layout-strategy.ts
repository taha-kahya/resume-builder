import type { LayoutId } from '../model/document-content.ts';
import type { ResolvedContent } from '../rendering/placeholders.ts';
import type { RenderNode } from '../rendering/render-tree.ts';

/**
 * One way of placing a CV's content on the page (the Strategy pattern).
 * Layouts decide placement only; how a section looks comes from the shared
 * section block builder. `arrange` is pure.
 */
export interface LayoutStrategy {
  readonly id: LayoutId;
  /** The name users see, e.g. "Classic". */
  readonly displayName: string;
  readonly description: string;
  /** The page body for content whose hidden and empty sections were already removed. */
  arrange(content: ResolvedContent): RenderNode[];
}
