import type { RenderNode } from '../rendering/render-tree.ts';
import { assertNever } from '../shared/assert-never.ts';

/** Every text in a node tree, in reading order: what the page says, for assertions. */
export function textsOf(node: RenderNode): string[] {
  switch (node.type) {
    case 'row':
    case 'column':
      return node.children.flatMap(textsOf);
    case 'list':
      return node.items;
    case 'heading':
    case 'text':
    case 'link':
      return [node.text];
    case 'divider':
      return [];
    default:
      return assertNever(node);
  }
}
