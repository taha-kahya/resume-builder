import { createDefaultEsmPreset, type JestConfigWithTsJest } from 'ts-jest';

const shared = {
  ...createDefaultEsmPreset({ tsconfig: 'tsconfig.json' }),
  testEnvironment: 'node',
  testEnvironmentOptions: {
    // Resolve @resume-builder/core from its TypeScript sources, like the typecheck does.
    // Jest adds "import" or "require" itself, depending on how each module is loaded.
    customExportConditions: ['source', 'node', 'node-addons'],
  },
  roots: ['<rootDir>/src'],
  moduleNameMapper: {
    // Compiled ESM imports end in .js; map them back to the .ts sources.
    [String.raw`^(\.{1,2}/.*)\.js$`]: '$1',
  },
} satisfies JestConfigWithTsJest;

const config: JestConfigWithTsJest = {
  // On GitHub Actions, failures also show as annotations on the run.
  reporters: process.env.GITHUB_ACTIONS ? ['default', 'github-actions'] : ['default'],
  projects: [
    // Fast tests with no database: services with fake repositories, pipes, filters.
    { ...shared, displayName: 'unit', testRegex: String.raw`(?<!\.int)\.spec\.ts$` },
    // Tests against a real PostgreSQL test database (see test/global-setup.ts).
    {
      ...shared,
      displayName: 'integration',
      testRegex: String.raw`\.int-spec\.ts$`,
      globalSetup: '<rootDir>/test/global-setup.ts',
      // Each file starts the app and registers users (bcrypt is slow on purpose);
      // with every package's tests running in parallel, 5 s is too tight.
      testTimeout: 20_000,
    },
  ],
};

export default config;
