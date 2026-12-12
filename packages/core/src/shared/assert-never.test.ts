import { describe, expect, it } from 'vitest';

import { assertNever } from './assert-never.ts';

describe('assertNever', () => {
  it('throws with the unexpected value in the message', () => {
    const unexpected = 'surprise' as never;

    expect(() => assertNever(unexpected)).toThrow('Unexpected value: "surprise"');
  });
});
