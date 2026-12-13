# Resume Builder

A web-based CV builder. You keep **one reusable profile** (education, experience, projects, skills, contact details) and build **many CVs** from it, each tailored to a different application. Templates, live preview, PDF export, version history and validation are included.

> CS442 Term Project · Ahmet Taha Kahya
> Status: **design phase.** The documentation describes the planned system; items marked *(planned)* do not exist in code yet.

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
| Testing | Vitest (core, web), Jest (api), Playwright (end-to-end) |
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

Overview of how they work together: [docs/design-patterns/README.md](docs/design-patterns/README.md).

## Repository structure *(planned)*

```
apps/
  web/        React + Vite frontend (editor, preview, PDF adapter)
  api/        NestJS REST API (auth, profile, documents, revisions)
packages/
  core/       Shared domain: document model, schemas, commands, validation, layouts
e2e/          Playwright tests of the main user flows
docs/         Product, architecture, design patterns, decisions
```

## Getting started

*Will be filled in once the codebase is set up.* See [docs/development.md](docs/development.md).

## Documentation

Start at the [documentation index](docs/README.md).
