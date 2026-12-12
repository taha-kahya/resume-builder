import { describe, expect, it } from 'vitest';

import { formatShortcut } from './platform.ts';

describe('formatShortcut', () => {
  it.each([
    ['mod+z', true, '⌘Z'],
    ['mod+shift+z', true, '⌘⇧Z'],
    ['mod+z', false, 'Ctrl+Z'],
    ['mod+shift+z', false, 'Ctrl+Shift+Z'],
  ])('formats %s (Apple: %s) as %s', (shortcut, apple, expected) => {
    expect(formatShortcut(shortcut, apple)).toBe(expected);
  });
});
