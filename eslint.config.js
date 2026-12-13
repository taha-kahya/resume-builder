// @ts-check
import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import { importX } from 'eslint-plugin-import-x';
import reactHooks from 'eslint-plugin-react-hooks';
import { reactRefresh } from 'eslint-plugin-react-refresh';
import globals from 'globals';
import { configs as tsConfigs } from 'typescript-eslint';

/**
 * Package boundaries (docs/architecture/overview.md#dependency-rules):
 * core depends on no framework and no app; web and api depend on core,
 * never on each other.
 */
const FRAMEWORK_IMPORTS = {
  react: ['react', 'react-dom', 'react/*', 'react-dom/*', '@react-pdf/*'],
  nest: ['@nestjs/*', '@prisma/*', 'prisma'],
};

/**
 * @param {string[]} group
 * @param {string} message
 */
function forbid(group, message) {
  return group.map((name) => ({ group: [name], message }));
}

export default defineConfig(
  {
    ignores: [
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      '**/node_modules/**',
      '**/generated/**',
    ],
  },

  eslint.configs.recommended,
  tsConfigs.strictTypeChecked,
  tsConfigs.stylisticTypeChecked,
  importX.flatConfigs.recommended,
  importX.flatConfigs.typescript,

  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    settings: {
      'import-x/resolver-next': [
        createTypeScriptImportResolver({
          alwaysTryTypes: true,
          // Resolve workspace packages to their TypeScript sources, like tsc, Vite and Jest do,
          // so linting works before @resume-builder/core is built (e.g. in CI).
          conditionNames: ['source', 'types', 'import', 'require', 'node', 'browser', 'default'],
        }),
      ],
    },
    rules: {
      // Readability limits from docs/code-quality.md
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'max-params': ['error', 3],
      'max-lines-per-function': ['warn', { max: 40, skipBlankLines: true, skipComments: true }],

      // Correctness
      eqeqeq: ['error', 'always'],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      // Numbers stringify predictably; needed for paths like `links.${index}.url`.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],

      // Module structure
      'import-x/no-cycle': 'error',
      'import-x/no-self-import': 'error',
      'import-x/no-relative-packages': 'error',
      'import-x/no-default-export': 'error',
    },
  },

  {
    files: ['packages/core/**'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            ...forbid(
              [...FRAMEWORK_IMPORTS.react, ...FRAMEWORK_IMPORTS.nest],
              'core must stay framework-free (ADR-0001).',
            ),
            ...forbid(
              ['@resume-builder/web', '@resume-builder/api'],
              'core must not depend on an app.',
            ),
          ],
        },
      ],
    },
  },
  {
    files: ['apps/web/**'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            ...forbid(FRAMEWORK_IMPORTS.nest, 'The web app must not use backend libraries.'),
            ...forbid(['@resume-builder/api'], 'web talks to api over HTTP only.'),
          ],
        },
      ],
    },
  },
  {
    files: ['apps/api/**'],
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        // NestJS injects dependencies using decorator metadata. These options stop
        // consistent-type-imports from turning injected classes into type-only imports.
        emitDecoratorMetadata: true,
        experimentalDecorators: true,
      },
    },
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            ...forbid(FRAMEWORK_IMPORTS.react, 'The API must not use frontend libraries.'),
            ...forbid(['@resume-builder/web'], 'api must not depend on web.'),
          ],
        },
      ],
      // NestJS modules are empty classes configured entirely by their decorator.
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
    },
  },

  {
    files: ['e2e/**'],
    languageOptions: { globals: globals.node },
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: forbid(
            ['@resume-builder/*'],
            'End-to-end tests use the app like a user does: through the browser and HTTP.',
          ),
        },
      ],
    },
  },

  {
    files: ['apps/web/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite()],
    languageOptions: { globals: globals.browser },
  },
  {
    // Components are functions too; their size guideline is ~150 lines (docs/code-quality.md#react).
    files: ['apps/web/**/*.tsx'],
    rules: {
      'max-lines-per-function': ['warn', { max: 150, skipBlankLines: true, skipComments: true }],
    },
  },

  {
    files: ['**/*.test.ts', '**/*.test.tsx', '**/*.spec.ts', '**/*.int-spec.ts'],
    rules: {
      'max-lines-per-function': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
  {
    // Tool config files must use default exports, and aren't part of any package's tsconfig.
    files: ['**/*.config.{js,mjs,cjs,ts}'],
    extends: [tsConfigs.disableTypeChecked],
    languageOptions: { globals: globals.node },
    rules: { 'import-x/no-default-export': 'off' },
  },

  {
    // Jest loads its global setup through a default export.
    files: ['apps/api/test/global-setup.ts'],
    rules: { 'import-x/no-default-export': 'off' },
  },

  prettier,
);
