import { describe, expect, it } from 'vitest';

import { isJsonEqual } from './json-equal.ts';

describe('isJsonEqual', () => {
  it.each([
    ['equal primitives', 'a', 'a'],
    ['nulls', null, null],
    ['equal arrays', [1, [2, 3]], [1, [2, 3]]],
    ['objects with keys in another order', { a: 1, b: { c: [] } }, { b: { c: [] }, a: 1 }],
  ])('is true for %s', (_, a, b) => {
    expect(isJsonEqual(a, b)).toBe(true);
  });

  it.each([
    ['different primitives', 'a', 'b'],
    ['null and an object', null, {}],
    ['arrays of different lengths', [1], [1, 2]],
    ['arrays in another order', [1, 2], [2, 1]],
    ['an array and an object', [], {}],
    ['objects with different keys', { a: 1 }, { b: 1 }],
    ['an object with an extra key', { a: 1 }, { a: 1, b: undefined }],
    ['nested differences', { a: { b: [1] } }, { a: { b: [2] } }],
  ])('is false for %s', (_, a, b) => {
    expect(isJsonEqual(a, b)).toBe(false);
  });
});
