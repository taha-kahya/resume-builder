import type { Theme } from '../model/document-content.ts';
import type { SectionId } from '../model/ids.ts';

/*
 * The layout-neutral output of a layout strategy and the input of a renderer:
 * plain data, no PDF or React types. See docs/design-patterns/strategy.md.
 */

/** Space between items; the renderer maps tokens to sizes using the theme's spacing. */
export type SpacingToken = 'xs' | 'sm' | 'md' | 'lg';

export type TextTone = 'body' | 'muted' | 'accent';

/** Children side by side. `between` pushes the first and last child to the edges. */
export interface RowNode {
  type: 'row';
  children: RenderNode[];
  gap: SpacingToken;
  justify?: 'start' | 'between';
}

/** Children stacked vertically. */
export interface ColumnNode {
  type: 'column';
  children: RenderNode[];
  gap: SpacingToken;
  /** Share of the row's width, e.g. 1 and 2 for a one-third sidebar. */
  widthRatio?: number;
  /** A tinted background, for a sidebar. */
  tint?: boolean;
  /** Don't split across pages, e.g. one entry. */
  keepTogether?: boolean;
  /** The document section this column shows, for linking findings to the page. */
  sectionId?: SectionId;
}

export interface HeadingNode {
  type: 'heading';
  /** 1: the name, 2: a section title, 3: an entry title. */
  level: 1 | 2 | 3;
  text: string;
}

export interface TextNode {
  type: 'text';
  text: string;
  tone: TextTone;
  bold?: boolean;
  italic?: boolean;
}

/** A bulleted list. */
export interface ListNode {
  type: 'list';
  items: string[];
}

export interface LinkNode {
  type: 'link';
  text: string;
  href: string;
}

export interface DividerNode {
  type: 'divider';
}

export type RenderNode =
  RowNode | ColumnNode | HeadingNode | TextNode | ListNode | LinkNode | DividerNode;

export type RenderNodeType = RenderNode['type'];

export interface RenderTree {
  pageSize: 'A4';
  theme: Theme;
  /** Top to bottom, `lg` apart, like the children of a column. */
  body: RenderNode[];
}
