import { describe, expect, it } from '@jest/globals';

import { BcryptPasswordHasher } from './password-hasher.ts';

/** Three bcrypt operations at cost 12 are slow by design, more so on a busy machine. */
const SLOW_HASHING_TIMEOUT_MS = 20_000;

describe('BcryptPasswordHasher', () => {
  const hasher = new BcryptPasswordHasher();

  it(
    'hashes with bcrypt at cost 12 and verifies only the right password',
    async () => {
      const hash = await hasher.hash('correct horse battery');

      expect(hash).toMatch(/^\$2[aby]\$12\$/);
      await expect(hasher.verify('correct horse battery', hash)).resolves.toBe(true);
      await expect(hasher.verify('wrong password', hash)).resolves.toBe(false);
    },
    SLOW_HASHING_TIMEOUT_MS,
  );
});
