import type {
  ColumnNode,
  DividerNode,
  HeadingNode,
  LinkNode,
  ListNode,
  RenderNode,
  RowNode,
  SpacingToken,
  TextNode,
  TextTone,
} from './render-tree.ts';

/*
 * Short constructors for render nodes, so layouts read like the page they build.
 * Empty values produce no node (null), and containers drop nulls, so optional
 * fields need no `if` at the call site.
 */

type Child = RenderNode | null | false;

const present = (children: readonly Child[]): RenderNode[] =>
  children.filter((child): child is RenderNode => child !== null && child !== false);

export function row(
  children: readonly Child[],
  { gap = 'sm', justify }: { gap?: SpacingToken; justify?: RowNode['justify'] } = {},
): RowNode {
  const node: RowNode = { type: 'row', children: present(children), gap };
  return justify === undefined ? node : { ...node, justify };
}

export function column(
  children: readonly Child[],
  options: Partial<Omit<ColumnNode, 'type' | 'children'>> = {},
): ColumnNode {
  const { gap = 'sm', ...rest } = options;
  return { type: 'column', children: present(children), gap, ...rest };
}

export function heading(level: HeadingNode['level'], text: string): HeadingNode | null {
  return text.trim() === '' ? null : { type: 'heading', level, text };
}

export function text(
  value: string,
  options: { tone?: TextTone; bold?: boolean; italic?: boolean } = {},
): TextNode | null {
  if (value.trim() === '') {
    return null;
  }
  const { tone = 'body', ...style } = options;
  return { type: 'text', text: value, tone, ...style };
}

export function list(items: readonly string[]): ListNode | null {
  const nonEmpty = items.filter((item) => item.trim() !== '');
  return nonEmpty.length === 0 ? null : { type: 'list', items: nonEmpty };
}

export function link(label: string, href: string): LinkNode | null {
  return href.trim() === '' ? null : { type: 'link', text: label.trim() || href, href };
}

export function divider(): DividerNode {
  return { type: 'divider' };
}
