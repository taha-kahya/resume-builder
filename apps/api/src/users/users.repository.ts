import type { NewUser, User } from './user.ts';

/** Storage for users. An abstract class, so it can double as the injection token. */
export abstract class UsersRepository {
  abstract findByEmail(email: string): Promise<User | null>;
  abstract findById(id: string): Promise<User | null>;
  /**
   * Creates the user together with an empty profile, atomically.
   * Throws EmailTakenError if the email is already registered.
   */
  abstract create(user: NewUser): Promise<User>;
}
