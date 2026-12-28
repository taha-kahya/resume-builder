# Resume Builder

A web-based CV builder. You keep **one reusable profile** (education, experience, projects, skills, contact details) and build **many CVs** from it, each tailored to a different application. Templates, live preview, PDF export, version history and validation are included.

> CS442 Term Project · Ahmet Taha Kahya

## Features

- **Profile management**: maintain your professional information once and reuse it everywhere.
- **Tailored documents**: build a CV by picking profile entries and editing them for one application.
- **Application context**: record the target company and role, and use `{{company}}` / `{{role}}` placeholders that fill in automatically.
- **Templates and customization**: switch layouts without re-entering data; reorder sections; adjust fonts, colors and spacing.
- **Live preview**: see the real PDF, including page breaks, while you edit.
- **PDF export**.
- **Undo / redo** for content, ordering and formatting changes.
- **Version history**: save revisions and restore earlier ones.
- **Duplication**: copy a CV for a new application without touching the original.
- **Profile-based updates**: pull profile changes into existing CVs, while keeping the edits you made in each CV.
- **Validation**: missing essential fields, unresolved placeholders and inconsistent dates are flagged before export.
- **JSON Resume import/export**: bring your data in from the open [JSON Resume](https://jsonresume.org/schema) format.

## Tech stack

| Layer | Technologies |
|---|---|
| Language | TypeScript (strict) everywhere |
| Frontend | React, Vite, Tailwind CSS, TanStack Query, React Router, dnd-kit |
| PDF | `@react-pdf/renderer` (preview and export, in the browser) |
| Backend | NestJS on Node.js, REST, JWT auth |
| Data | PostgreSQL, Prisma ORM |
| Shared domain | `packages/core`: framework-free TypeScript + Zod |
| Testing | Vitest (core, web), Jest (api), Playwright and axe (end-to-end, accessibility) |
| Tooling | pnpm workspaces, ESLint, Prettier, Docker Compose, GitHub Actions |

Details and rationale: [docs/architecture/tech-stack.md](docs/architecture/tech-stack.md).

## Design patterns

Six Gang of Four patterns form the core of the design. Each has its own document with a class diagram, the role mapping and trade-offs.

| Pattern | Used for |
|---|---|
| [Command](docs/design-patterns/command.md) | Undo / redo of every editing operation |
| [Memento](docs/design-patterns/memento.md) | Saved revisions and restoring them |
| [Prototype](docs/design-patterns/prototype.md) | Duplicating documents |
| [Strategy](docs/design-patterns/strategy.md) | Interchangeable layouts (single-column, two-column) |
| [Adapter](docs/design-patterns/adapter.md) | Isolating the PDF library from the document model |
| [Chain of Responsibility](docs/design-patterns/chain-of-responsibility.md) | Document validation |

The editor also uses a [Circuit Breaker](docs/design-patterns/circuit-breaker.md) to pause autosave during API outages and resume with the latest edits.

Overview of how they work together, plus two supporting patterns (Template Method, Observer): [docs/design-patterns/README.md](docs/design-patterns/README.md).

## Repository structure

```
apps/
  web/        React + Vite frontend (editor, preview, PDF adapter)
  api/        NestJS REST API (auth, profile, documents, revisions)
packages/
  core/       Shared domain: document model, schemas, commands, validation, layouts
e2e/          Playwright tests of the main user flows
docs/         Product, architecture, design patterns, decisions
```

## Quick start

You need Node.js 22.13+ (pinned in `.nvmrc`), pnpm through Corepack, and Docker for PostgreSQL.

```bash
nvm use                                     # Node version from .nvmrc
corepack enable                             # provides the pinned pnpm
pnpm install
cp apps/api/.env.example apps/api/.env      # defaults match compose.yaml
docker compose up -d                        # PostgreSQL on localhost:5433
pnpm --filter @resume-builder/api prisma migrate deploy
pnpm dev                                    # web on :5173, api on :3000
```

Open <http://localhost:5173>, create an account, and fill in your profile, by hand or by importing a [JSON Resume](https://jsonresume.org/schema) file. Then create a CV from it with *New CV*.

### Checks

```bash
pnpm lint && pnpm typecheck
pnpm test                                   # unit and integration tests (needs the database)
pnpm --filter @resume-builder/e2e exec playwright install chromium   # once
pnpm test:e2e                               # end-to-end and accessibility tests in a browser
```

CI runs all of them on every push to `main`. Details, scripts and environment variables: [docs/development.md](docs/development.md).

## Documentation

Start at the [documentation index](docs/README.md).
