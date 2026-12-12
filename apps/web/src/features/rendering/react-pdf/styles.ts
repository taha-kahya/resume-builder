import { StyleSheet } from '@react-pdf/renderer';
import type { SpacingToken, TextTone, Theme } from '@resume-builder/core';

import { fontFamilyOf } from './fonts.ts';

const INK = '#1c1b1a';
const MUTED = '#6b6660';
const RULE = '#d9d3ca';

/** Points per spacing token at "normal" spacing. */
const SPACING_POINTS: Readonly<Record<SpacingToken, number>> = { xs: 2, sm: 5, md: 9, lg: 16 };
const SPACING_SCALE: Readonly<Record<Theme['spacing'], number>> = {
  compact: 0.75,
  normal: 1,
  relaxed: 1.3,
};
const PAGE_MARGIN = 40;

export interface PdfStyles {
  sheet: ReturnType<typeof createSheet>;
  gap: (token: SpacingToken) => number;
  tone: Readonly<Record<TextTone, string>>;
}

/** Mixes a hex color with white; `amount` 0 keeps the color, 1 gives white. */
export function lighten(hex: string, amount: number): string {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return `#${channels
    .map((channel) =>
      Math.round(channel + (255 - channel) * amount)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

function createSheet(theme: Theme, scale: number) {
  const size = theme.baseFontSize;
  return StyleSheet.create({
    page: {
      fontFamily: fontFamilyOf(theme.fontFamily),
      fontSize: size,
      lineHeight: 1.35,
      color: INK,
      padding: PAGE_MARGIN * scale,
      // The body's blocks (header, sections, columns) are stacked this far apart.
      gap: SPACING_POINTS.lg * scale,
    },
    heading1: { fontSize: size * 2.2, fontWeight: 700, lineHeight: 1.15 },
    heading2: {
      fontSize: size * 1.1,
      fontWeight: 700,
      color: theme.accentColor,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
    },
    heading3: { fontSize: size * 1.05, fontWeight: 700 },
    bold: { fontWeight: 700 },
    italic: { fontStyle: 'italic' },
    tint: { backgroundColor: lighten(theme.accentColor, 0.92), padding: 10 * scale },
    divider: { height: 0.75, backgroundColor: RULE },
    listItem: { flexDirection: 'row', gap: 4 },
    bullet: { color: theme.accentColor },
    link: { color: theme.accentColor, textDecoration: 'none' },
  });
}

const cache = new Map<string, PdfStyles>();

/** react-pdf styles for a theme, created once per distinct theme. */
export function stylesFor(theme: Theme): PdfStyles {
  const key = JSON.stringify(theme);
  const cached = cache.get(key);
  if (cached) {
    return cached;
  }
  const scale = SPACING_SCALE[theme.spacing];
  const sheet = createSheet(theme, scale);
  const styles: PdfStyles = {
    sheet,
    gap: (token) => SPACING_POINTS[token] * scale,
    tone: { body: INK, muted: MUTED, accent: theme.accentColor },
  };
  cache.set(key, styles);
  return styles;
}
