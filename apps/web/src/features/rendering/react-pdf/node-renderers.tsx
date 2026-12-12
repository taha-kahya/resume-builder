import { Link, Text, View } from '@react-pdf/renderer';
import type { RenderNode, RenderNodeType } from '@resume-builder/core';
import type { ReactElement } from 'react';

import type { PdfStyles } from './styles.ts';

export interface RenderContext {
  styles: PdfStyles;
  /** Renders a child node; containers use it for their children. */
  render: (node: RenderNode, key: number) => ReactElement;
}

type NodeOf<K extends RenderNodeType> = Extract<RenderNode, { type: K }>;

/**
 * How each render node becomes react-pdf elements. A lookup map rather than a
 * switch: a new node type is a compile error here until it has a renderer.
 */
export const NODE_RENDERERS: {
  [K in RenderNodeType]: (node: NodeOf<K>, context: RenderContext) => ReactElement;
} = {
  row: (node, { styles, render }) => (
    <View
      style={{
        flexDirection: 'row',
        gap: styles.gap(node.gap),
        justifyContent: node.justify === 'between' ? 'space-between' : 'flex-start',
        alignItems: 'flex-start',
      }}
    >
      {node.children.map(render)}
    </View>
  ),
  column: (node, { styles, render }) => (
    <View
      wrap={!node.keepTogether}
      style={[
        { flexDirection: 'column', gap: styles.gap(node.gap) },
        node.widthRatio === undefined ? {} : { flex: node.widthRatio },
        node.tint ? styles.sheet.tint : {},
      ]}
    >
      {node.children.map(render)}
    </View>
  ),
  heading: (node, { styles }) => (
    <Text style={styles.sheet[`heading${node.level}`]}>{node.text}</Text>
  ),
  text: (node, { styles }) => (
    <Text
      style={[
        { color: styles.tone[node.tone] },
        node.bold ? styles.sheet.bold : {},
        node.italic ? styles.sheet.italic : {},
      ]}
    >
      {node.text}
    </Text>
  ),
  list: (node, { styles }) => (
    <View style={{ gap: styles.gap('xs') }}>
      {node.items.map((item, index) => (
        <View key={index} style={styles.sheet.listItem}>
          <Text style={styles.sheet.bullet}>•</Text>
          <Text style={{ flex: 1 }}>{item}</Text>
        </View>
      ))}
    </View>
  ),
  link: (node, { styles }) => (
    <Link src={node.href} style={styles.sheet.link}>
      {node.text}
    </Link>
  ),
  divider: (_node, { styles }) => <View style={styles.sheet.divider} />,
};

/** Renders any node through its entry in NODE_RENDERERS. */
export function renderNode(node: RenderNode, context: RenderContext): ReactElement {
  const renderer = NODE_RENDERERS[node.type] as (
    node: RenderNode,
    context: RenderContext,
  ) => ReactElement;
  return renderer(node, context);
}
