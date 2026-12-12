import { Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';

/** Hashes and checks passwords. Abstract, so unit tests can swap in a fast fake. */
export abstract class PasswordHasher {
  abstract hash(password: string): Promise<string>;
  abstract verify(password: string, hash: string): Promise<boolean>;
}

/** Cost factor from ADR-0006: about 250 ms per hash on a laptop. */
export const BCRYPT_COST = 12;

@Injectable()
export class BcryptPasswordHasher extends PasswordHasher {
  hash(password: string): Promise<string> {
    return bcrypt.hash(password, BCRYPT_COST);
  }

  verify(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}
