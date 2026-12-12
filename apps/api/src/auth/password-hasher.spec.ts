import { describe, expect, it } from '@jest/globals';

import { BcryptPasswordHasher } from './password-hasher.ts';

describe('BcryptPasswordHasher', () => {
  const hasher = new BcryptPasswordHasher();

  it('hashes with bcrypt at cost 12 and verifies only the right password', async () => {
    const hash = await hasher.hash('correct horse battery');

    expect(hash).toMatch(/^\$2[aby]\$12\$/);
    await expect(hasher.verify('correct horse battery', hash)).resolves.toBe(true);
    await expect(hasher.verify('wrong password', hash)).resolves.toBe(false);
  });
});
