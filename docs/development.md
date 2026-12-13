# Development

How to set up, run and test the project, and how changes flow into `main`.

## Prerequisites

- Node.js 22.13+ (the version is pinned in `.nvmrc`, so `nvm use` picks it up)
- pnpm 12, run through Corepack (`corepack enable`). The exact version is pinned in `package.json` (`packageManager`).
- Docker, e.g. Docker Desktop or OrbStack (for PostgreSQL)

## Setup

```bash
nvm use                                     # Node version from .nvmrc
corepack enable                             # provides the pinned pnpm
pnpm install                                # also generates the Prisma client
cp apps/api/.env.example apps/api/.env      # defaults match compose.yaml
docker compose up -d                        # PostgreSQL on localhost:5433
pnpm --filter @resume-builder/api prisma migrate deploy   # create the schema
pnpm dev                                    # web on :5173, api on :3000
```

Check the API with `curl localhost:3000/api/health`, which returns `{"status":"ok"}`.

The database listens on host port **5433**, so it doesn't clash with a locally installed PostgreSQL on 5432. To use another port, set `POSTGRES_PORT` when running `docker compose` and update `DATABASE_URL` to match.

After pulling new migrations, run `prisma migrate deploy` again. After changing `schema.prisma`, create a migration with `pnpm --filter @resume-builder/api prisma migrate dev --name <change>`, then run `prisma generate` (Prisma 7 no longer does that automatically).

## Environment variables

The API reads `apps/api/.env` (Node's `--env-file-if-exists`). At startup, `AppConfig` validates every variable and the app refuses to start, listing all problems, if any are missing or invalid. Code injects `AppConfig` instead of reading `process.env`.

| Variable | Package | Purpose |
|---|---|---|
| `DATABASE_URL` | api | PostgreSQL connection string |
| `PORT` | api | HTTP port (default `3000`) |
| `JWT_SECRET` | api | Secret for signing access tokens, at least 32 characters |
| `JWT_EXPIRES_IN` | api | Token lifetime such as `15m`, `24h` or `7d` (default `24h`) |
| `VITE_API_URL` | web | Base URL of the API, read at build time (default `/api`, which Vite's dev server proxies to the API) |

## Scripts

Run from the repository root:

| Command | What it does |
|---|---|
| `pnpm dev` | Build `core` once, then run core, web and api in watch mode |
| `pnpm build` | Build all packages (core first, since the API build uses its output) |
| `pnpm test` | Run all tests (Vitest for core and web, Jest for api). The API's integration tests need the database running (`docker compose up -d`). |
| `pnpm test:e2e` | Run the [end-to-end tests](#end-to-end-tests) in a browser |
| `pnpm lint` / `pnpm lint:fix` | ESLint across the workspace, including the package boundary rules |
| `pnpm typecheck` | `tsc --noEmit` in every package |
| `pnpm format` / `pnpm format:check` | Prettier (Markdown is excluded) |

To run a script in one package, filter by name, e.g. `pnpm --filter @resume-builder/core test`. Inside a package folder, plain `pnpm test` works too.

Web and API tests import `core` straight from its TypeScript sources (the `source` export condition), so they need no build first. The running API is different: it is plain Node and loads `core`'s compiled output, so `pnpm dev` builds `core` first. To run only the API, build `core` once yourself: `pnpm --filter @resume-builder/core build`.

### API tests

The API's Jest config has two projects:

| Project | Files | Needs |
|---|---|---|
| `unit` | `*.spec.ts` | nothing; run alone with `pnpm --filter @resume-builder/api test:unit` |
| `integration` | `*.int-spec.ts` | PostgreSQL |

Integration tests use a separate database, `resume_builder_test`, in the same container (override with `TEST_DATABASE_URL`). Before they run, `prisma migrate deploy` creates it if needed and applies pending migrations; it never deletes data. Each test creates its own uniquely named data, so tests don't need an empty database and can run in parallel.

### End-to-end tests

`e2e/` holds [Playwright](https://playwright.dev) tests of the main user flows: registering and logging in, filling in the profile and creating a CV, editing with autosave and undo, PDF export, restoring a version, duplicating, reviewing profile updates, and JSON Resume import and export. They drive Chromium against the real web app, API and database.

```bash
pnpm --filter @resume-builder/e2e exec playwright install chromium   # once
pnpm test:e2e
```

If `pnpm dev` is running, the tests use those servers. Otherwise Playwright starts the API (`pnpm start`, so build first with `pnpm build`) and the web dev server itself. Each test registers its own `e2e-…@example.com` account through the API, so tests run in parallel and need no empty database; they do leave those accounts in the development database.

`accessibility.spec.ts` runs axe on each page, dialog and editor panel ([accessibility](product/ui-design.md#accessibility)). Tests find elements by role and label, as users and screen readers do. Shared steps live in `e2e/support/`: the `account` fixture (a new account with the page logged in), sample data that is created through the API, and `EditorPage`, a page object for the editor.

## Git workflow

This is a single-developer project, so there are no feature branches or pull requests: work is committed **directly to `main`**.

- Keep `main` working: run `pnpm lint`, `pnpm typecheck` and `pnpm test` before pushing.
- Make small, focused commits, one logical change each.
- Self-review each change against the [code-quality checklist](code-quality.md#review-checklist) before committing.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/):

  ```
  feat(core): add MoveSectionCommand
  fix(api): scope revision query by userId
  docs(patterns): add adapter class diagram
  test(core): cover date edge cases in DateConsistencyHandler
  refactor(web): extract useAutosave hook
  ```

## Continuous integration

GitHub Actions ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)) runs two jobs on every push to `main`:

- **check:** install → `lint` → `format:check` → `typecheck` → `test` → `build`, with a PostgreSQL service container for the API's integration tests.
- **e2e:** builds the API, migrates a fresh database and runs the end-to-end tests. When a test fails, its trace and screenshot are uploaded as the `playwright-report` artifact.

## Deployment (optional)

A live demo is a nice-to-have. A free-tier setup that fits the architecture:

| Part | Host |
|---|---|
| Web (static build) | Vercel or Netlify |
| API (Node) | Render or Railway |
| Database | Neon or Supabase (managed PostgreSQL) |

Because PDFs are rendered in the browser ([ADR-0004](decisions/0004-client-side-pdf-rendering.md)), the API needs no special runtime.

The web app calls the API at `/api` on its own origin (in development, Vite's proxy forwards it). On separate hosts, the simplest setup keeps that: a rewrite of `/api/*` to the API on the web host, which Vercel and Netlify both support. The alternative is to build the web app with `VITE_API_URL` set to the API's own domain; the API would then also need CORS, which it doesn't enable yet.
