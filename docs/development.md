# Development

How to set up, run and test the project, and how changes flow into `main`. Setup sections will be completed once the codebase is scaffolded.

## Prerequisites

- Node.js 22.13+ (the version is pinned in `.nvmrc`, so `nvm use` picks it up)
- pnpm 12, run through Corepack (`corepack enable`). The exact version is pinned in `package.json` (`packageManager`).
- Docker Desktop (for PostgreSQL)

## Setup *(planned)*

```bash
pnpm install
cp apps/api/.env.example apps/api/.env      # then set JWT_SECRET
docker compose up -d                        # PostgreSQL on localhost:5432
pnpm --filter api prisma migrate dev        # create the schema
pnpm dev                                    # web on :5173, api on :3000
```

## Environment variables *(planned)*

| Variable | Package | Purpose |
|---|---|---|
| `DATABASE_URL` | api | PostgreSQL connection string |
| `JWT_SECRET` | api | Secret for signing access tokens |
| `JWT_EXPIRES_IN` | api | Token lifetime (default `24h`) |
| `CORS_ORIGIN` | api | Allowed frontend origin |
| `VITE_API_URL` | web | Base URL of the API |

The API validates these at startup and refuses to start if any are missing or invalid.

## Scripts *(planned)*

| Command | What it does |
|---|---|
| `pnpm dev` | Run web and api in watch mode |
| `pnpm build` | Build all packages |
| `pnpm test` | Run all tests (Vitest for core/web, Jest for api) |
| `pnpm lint` | ESLint across the workspace |
| `pnpm typecheck` | `tsc --noEmit` across the workspace |
| `pnpm format` | Prettier |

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

## Continuous integration *(planned)*

GitHub Actions on every push to `main`: install → `lint` → `typecheck` → `test` (with a PostgreSQL service container for API integration tests).

## Deployment (optional)

A live demo is a nice-to-have. A free-tier setup that fits the architecture:

| Part | Host |
|---|---|
| Web (static build) | Vercel or Netlify |
| API (Node) | Render or Railway |
| Database | Neon or Supabase (managed PostgreSQL) |

Because PDFs are rendered in the browser ([ADR-0004](decisions/0004-client-side-pdf-rendering.md)), the API needs no special runtime.
