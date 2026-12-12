import { BASE_FONT_SIZE, FONT_IDS, SPACING_IDS, type Theme } from '@resume-builder/core';

import type { Choice } from '../../../../shared/ui/index.ts';

type ChoiceText = Omit<Choice<string>, 'value'>;

/** Every font in core needs an entry here: a new one is a compile error until it is offered. */
const FONT_TEXT: Readonly<Record<Theme['fontFamily'], ChoiceText>> = {
  inter: { label: 'Inter', hint: 'Clean sans-serif', labelClassName: 'font-sans' },
  'source-serif': {
    label: 'Source Serif',
    hint: 'Traditional serif',
    labelClassName: 'font-serif',
  },
};

const SPACING_TEXT: Readonly<Record<Theme['spacing'], ChoiceText>> = {
  compact: { label: 'Compact', hint: 'Fits more' },
  normal: { label: 'Normal' },
  relaxed: { label: 'Relaxed', hint: 'More air' },
};

export const FONT_CHOICES: readonly Choice<Theme['fontFamily']>[] = FONT_IDS.map((value) => ({
  value,
  ...FONT_TEXT[value],
}));

export const SPACING_CHOICES: readonly Choice<Theme['spacing']>[] = SPACING_IDS.map((value) => ({
  value,
  ...SPACING_TEXT[value],
}));

/** 9, 9.5, … 12 points. */
export const FONT_SIZES: readonly number[] = Array.from(
  { length: (BASE_FONT_SIZE.max - BASE_FONT_SIZE.min) / BASE_FONT_SIZE.step + 1 },
  (_, index) => BASE_FONT_SIZE.min + index * BASE_FONT_SIZE.step,
);

/** Calm, print-safe accent colors; any other can be picked as a custom color. */
export const ACCENT_PRESETS: readonly { name: string; color: string }[] = [
  { name: 'Ink blue', color: '#2b4c7e' },
  { name: 'Forest', color: '#3f6b4f' },
  { name: 'Burgundy', color: '#7e2b3f' },
  { name: 'Teal', color: '#1f6f78' },
  { name: 'Slate', color: '#4a5566' },
  { name: 'Black', color: '#1c1b1a' },
];
