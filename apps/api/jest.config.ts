import { createDefaultEsmPreset, type JestConfigWithTsJest } from 'ts-jest';

const config: JestConfigWithTsJest = {
  ...createDefaultEsmPreset({ tsconfig: 'tsconfig.json' }),
  testEnvironment: 'node',
  testEnvironmentOptions: {
    // Resolve @resume-builder/core from its TypeScript sources, like the typecheck does.
    // Jest adds "import" or "require" itself, depending on how each module is loaded.
    customExportConditions: ['source', 'node', 'node-addons'],
  },
  roots: ['<rootDir>/src'],
  testRegex: String.raw`\.spec\.ts$`,
  moduleNameMapper: {
    // Compiled ESM imports end in .js; map them back to the .ts sources.
    [String.raw`^(\.{1,2}/.*)\.js$`]: '$1',
  },
};

export default config;
