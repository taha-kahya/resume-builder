import { Injectable } from '@nestjs/common';

import type { NewUser, User } from './user.ts';
import { UsersRepository } from './users.repository.ts';

/** Emails are compared case-insensitively: "Ada@Example.com" is "ada@example.com". */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}

  findByEmail(email: string): Promise<User | null> {
    return this.users.findByEmail(normalizeEmail(email));
  }

  findById(id: string): Promise<User | null> {
    return this.users.findById(id);
  }

  /** Creates a user with an empty profile. Throws EmailTakenError for a registered email. */
  create({ email, passwordHash }: NewUser): Promise<User> {
    return this.users.create({ email: normalizeEmail(email), passwordHash });
  }
}
