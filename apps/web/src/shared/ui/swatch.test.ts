import { describe, expect, it } from 'vitest';

import { swatchFor } from './swatch.ts';

describe('swatchFor', () => {
  it('always gives a company the same swatch, ignoring case', () => {
    expect(swatchFor('Spotify')).toBe(swatchFor('spotify'));
  });

  it('spreads names over the swatches', () => {
    const names = ['Spotify', 'Google', 'Acme', 'Initech', 'Globex', 'Umbrella', 'Hooli', 'Stark'];

    expect(new Set(names.map(swatchFor)).size).toBeGreaterThan(2);
  });
});
