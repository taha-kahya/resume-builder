import { randomUUID } from 'node:crypto';

import { EmailTakenError } from '../../src/users/email-taken.error.ts';
import type { NewUser, User } from '../../src/users/user.ts';
import { UsersRepository } from '../../src/users/users.repository.ts';

/** A UsersRepository for unit tests: same contract, kept in memory. */
export class InMemoryUsersRepository extends UsersRepository {
  private readonly users = new Map<string, User>();

  findByEmail(email: string): Promise<User | null> {
    const user = [...this.users.values()].find((candidate) => candidate.email === email);
    return Promise.resolve(user ?? null);
  }

  findById(id: string): Promise<User | null> {
    return Promise.resolve(this.users.get(id) ?? null);
  }

  async create(newUser: NewUser): Promise<User> {
    if (await this.findByEmail(newUser.email)) {
      throw new EmailTakenError();
    }
    const user = { id: randomUUID(), ...newUser };
    this.users.set(user.id, user);
    return user;
  }
}
