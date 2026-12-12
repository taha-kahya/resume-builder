import { PasswordHasher } from '../../src/auth/password-hasher.ts';

/** Instant, reversible "hashing" for unit tests; bcrypt itself is tested separately. */
export class FakePasswordHasher extends PasswordHasher {
  hash(password: string): Promise<string> {
    return Promise.resolve(`hashed:${password}`);
  }

  verify(password: string, hash: string): Promise<boolean> {
    return Promise.resolve(hash === `hashed:${password}`);
  }
}
