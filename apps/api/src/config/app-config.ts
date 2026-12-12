import { z } from 'zod';

const SECONDS_PER_UNIT = { s: 1, m: 60, h: 3600, d: 86_400 } as const;

/** A duration like "90s", "15m", "24h" or "7d", converted to seconds. */
const durationSchema = z
  .string()
  .regex(/^\d+[smhd]$/, 'must be a duration like 15m, 24h or 7d')
  .transform((value) => {
    const unit = value.at(-1) as keyof typeof SECONDS_PER_UNIT;
    return Number.parseInt(value, 10) * SECONDS_PER_UNIT[unit];
  });

const envSchema = z.object({
  DATABASE_URL: z.url({
    protocol: /^postgres(ql)?$/,
    error: (issue) => (issue.input === undefined ? 'is required' : 'must be a postgresql:// URL'),
  }),
  PORT: z.coerce.number().int().min(1).max(65_535).default(3000),
  JWT_SECRET: z
    .string({ error: 'is required' })
    .min(32, 'must be at least 32 characters (e.g. openssl rand -base64 32)'),
  JWT_EXPIRES_IN: durationSchema.prefault('24h'),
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
  readonly jwtSecret: string;
  readonly jwtExpiresInSeconds: number;

  private constructor(env: z.output<typeof envSchema>) {
    this.databaseUrl = env.DATABASE_URL;
    this.port = env.PORT;
    this.jwtSecret = env.JWT_SECRET;
    this.jwtExpiresInSeconds = env.JWT_EXPIRES_IN;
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
