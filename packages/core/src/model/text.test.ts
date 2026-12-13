import { describe, expect, it } from 'vitest';

import { truncateText } from './text.ts';

describe('truncateText', () => {
  it('keeps a text that fits', () => {
    expect(truncateText('Backend CV', 10)).toBe('Backend CV');
  });

  it('cuts a longer text to the limit, ending in an ellipsis', () => {
    expect(truncateText('Backend CV for Spotify', 10)).toBe('Backend C…');
  });
});
