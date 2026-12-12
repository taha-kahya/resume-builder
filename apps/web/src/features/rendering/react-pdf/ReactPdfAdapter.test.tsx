import { Link, Text, View } from '@react-pdf/renderer';
import { aTheme } from '@resume-builder/core/testing';
import type { RenderNode } from '@resume-builder/core';
import { isValidElement, type ReactElement } from 'react';
import { describe, expect, it } from 'vitest';

import { renderNode, type RenderContext } from './node-renderers.tsx';
import { lighten, stylesFor } from './styles.ts';

const theme = aTheme({ accentColor: '#2b4c7e', baseFontSize: 10, spacing: 'normal' });
const styles = stylesFor(theme);
const context: RenderContext = { styles, render: (node) => renderNode(node, context) };
const render = (node: RenderNode) =>
  renderNode(node, context) as ReactElement<Record<string, unknown>>;

/** react-pdf style props may be arrays; merge them to assert on the result. */
const styleOf = (element: ReactElement<Record<string, unknown>>) =>
  Object.assign({}, ...[element.props.style].flat()) as Record<string, unknown>;

describe('ReactPdfAdapter node renderers', () => {
  it('renders text with the tone color and emphasis', () => {
    const element = render({ type: 'text', text: 'Acme', tone: 'accent', bold: true });

    expect(element.type).toBe(Text);
    expect(element.props.children).toBe('Acme');
    expect(styleOf(element)).toMatchObject({ color: '#2b4c7e', fontWeight: 700 });
  });

  it('renders headings scaled from the base font size', () => {
    expect(styleOf(render({ type: 'heading', level: 1, text: 'Ada' }))).toMatchObject({
      fontSize: 22,
    });
    expect(styleOf(render({ type: 'heading', level: 2, text: 'Experience' }))).toMatchObject({
      color: '#2b4c7e',
      textTransform: 'uppercase',
    });
  });

  it('renders a justified row and a weighted, tinted, unbreakable column', () => {
    const row = render({ type: 'row', gap: 'md', justify: 'between', children: [] });
    const column = render({
      type: 'column',
      gap: 'sm',
      widthRatio: 2,
      tint: true,
      keepTogether: true,
      children: [],
    });

    expect(row.type).toBe(View);
    expect(styleOf(row)).toMatchObject({
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: 9,
    });
    expect(column.props.wrap).toBe(false);
    expect(styleOf(column)).toMatchObject({ flex: 2, backgroundColor: lighten('#2b4c7e', 0.92) });
  });

  it('renders a list as one bulleted row per item, and links with their target', () => {
    const list = render({ type: 'list', items: ['One', 'Two'] });
    const link = render({ type: 'link', text: 'GitHub', href: 'https://github.com/ada' });

    expect((list.props.children as unknown[]).filter(isValidElement)).toHaveLength(2);
    expect(link.type).toBe(Link);
    expect(link.props.src).toBe('https://github.com/ada');
  });

  it('scales spacing with the theme', () => {
    expect(stylesFor(aTheme({ spacing: 'compact' })).gap('lg')).toBeLessThan(
      stylesFor(aTheme({ spacing: 'relaxed' })).gap('lg'),
    );
  });
});

describe('lighten', () => {
  it('mixes a color with white', () => {
    expect(lighten('#000000', 0.5)).toBe('#808080');
    expect(lighten('#2b4c7e', 0)).toBe('#2b4c7e');
    expect(lighten('#2b4c7e', 1)).toBe('#ffffff');
  });
});
