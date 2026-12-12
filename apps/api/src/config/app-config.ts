import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.url({
    protocol: /^postgres(ql)?$/,
    error: (issue) => (issue.input === undefined ? 'is required' : 'must be a postgresql:// URL'),
  }),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
});

export class InvalidConfigError extends Error {
  constructor(readonly problems: readonly string[]) {
    super(`Invalid environment variables:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    this.name = 'InvalidConfigError';
  }
}

/** Typed, validated application settings. Inject it instead of reading process.env. */
export class AppConfig {
  readonly databaseUrl: string;
  readonly port: number;

  private constructor(env: z.infer<typeof envSchema>) {
    this.databaseUrl = env.DATABASE_URL;
    this.port = env.PORT;
  }

  /** Validates the environment, reporting every problem at once. */
  static fromEnv(env: Readonly<Record<string, string | undefined>>): AppConfig {
    const result = envSchema.safeParse(env);
    if (!result.success) {
      throw new InvalidConfigError(
        result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
      );
    }
    return new AppConfig(result.data);
  }
}
