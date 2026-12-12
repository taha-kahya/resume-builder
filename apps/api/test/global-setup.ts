import { execFileSync } from 'node:child_process';

/** Integration tests run against their own database, never the development one. */
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://resume:resume@localhost:5433/resume_builder_test';

/**
 * Runs once before the integration tests: creates the test database if needed and
 * applies pending migrations (never destructive), then points DATABASE_URL at it
 * (and sets a JWT secret) for the test workers started next. Tests create their own uniquely named data,
 * so they don't depend on an empty database and can run in parallel.
 */
export default function globalSetup(): void {
  process.env.DATABASE_URL = TEST_DATABASE_URL;
  process.env.JWT_SECRET ??= 'integration-test-secret-integration-test-secret';
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], { stdio: 'ignore' });
}
