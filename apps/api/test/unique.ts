import { randomUUID } from 'node:crypto';

/** An email no other test uses, so integration tests can share one database. */
export function uniqueEmail(): string {
  return `user-${randomUUID()}@example.com`;
}
