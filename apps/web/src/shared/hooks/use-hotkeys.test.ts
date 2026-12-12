import { describe, expect, it } from 'vitest';

import { matchesShortcut } from './use-hotkeys.ts';

const key = (init: KeyboardEventInit) => new KeyboardEvent('keydown', init);

describe('matchesShortcut', () => {
  it('accepts ⌘ or Ctrl for "mod"', () => {
    expect(matchesShortcut(key({ key: 'z', metaKey: true }), 'mod+z')).toBe(true);
    expect(matchesShortcut(key({ key: 'z', ctrlKey: true }), 'mod+z')).toBe(true);
  });

  it('requires exactly the given modifiers', () => {
    expect(matchesShortcut(key({ key: 'z' }), 'mod+z')).toBe(false);
    expect(matchesShortcut(key({ key: 'Z', ctrlKey: true, shiftKey: true }), 'mod+z')).toBe(false);
    expect(matchesShortcut(key({ key: 'Z', ctrlKey: true, shiftKey: true }), 'mod+shift+z')).toBe(
      true,
    );
  });
});
