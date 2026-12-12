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
pnpm dev                                    # web on :5173, api on :3000
```

Check the API with `curl localhost:3000/api/health`, which returns `{"status":"ok"}`.

The database listens on host port **5433**, so it doesn't clash with a locally installed PostgreSQL on 5432. To use another port, set `POSTGRES_PORT` when running `docker compose` and update `DATABASE_URL` to match.

Once the schema has models, create or update it with `pnpm --filter @resume-builder/api prisma migrate dev`.

## Environment variables

The API reads `apps/api/.env` (Node's `--env-file-if-exists`). At startup, `AppConfig` validates every variable and the app refuses to start, listing all problems, if any are missing or invalid. Code injects `AppConfig` instead of reading `process.env`.

| Variable | Package | Purpose | Status |
|---|---|---|---|
| `DATABASE_URL` | api | PostgreSQL connection string | in use |
| `PORT` | api | HTTP port (default `3000`) | in use |
| `JWT_SECRET` | api | Secret for signing access tokens | *planned* |
| `JWT_EXPIRES_IN` | api | Token lifetime (default `24h`) | *planned* |
| `CORS_ORIGIN` | api | Allowed frontend origin | *planned* |
| `VITE_API_URL` | web | Base URL of the API | *planned* |

## Scripts

Run from the repository root:

| Command | What it does |
|---|---|
| `pnpm dev` | Run web and api in watch mode |
| `pnpm build` | Build all packages (core first, since the API build uses its output) |
| `pnpm test` | Run all tests (Vitest for core and web, Jest for api) |
| `pnpm lint` / `pnpm lint:fix` | ESLint across the workspace, including the package boundary rules |
| `pnpm typecheck` | `tsc --noEmit` in every package |
| `pnpm format` / `pnpm format:check` | Prettier (Markdown is excluded) |

To run a script in one package, filter by name, e.g. `pnpm --filter @resume-builder/core test`. Inside a package folder, plain `pnpm test` works too.

Web and API tests import `core` straight from its TypeScript sources (the `source` export condition), so they need no build first.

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

GitHub Actions ([`.github/workflows/ci.yml`](../.github/workflows/ci.yml)) runs on every push to `main`: install → `lint` → `format:check` → `typecheck` → `test` → `build`. A PostgreSQL service container will be added along with the first API integration tests.

## Deployment (optional)

A live demo is a nice-to-have. A free-tier setup that fits the architecture:

| Part | Host |
|---|---|
| Web (static build) | Vercel or Netlify |
| API (Node) | Render or Railway |
| Database | Neon or Supabase (managed PostgreSQL) |

Because PDFs are rendered in the browser ([ADR-0004](decisions/0004-client-side-pdf-rendering.md)), the API needs no special runtime.
