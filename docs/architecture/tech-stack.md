# Tech stack

Every technology used, what it does in this project, and why it was chosen over the obvious alternative. The stack follows the project proposal; additions made during planning are marked **(added)**.

## Language

| Technology | Role | Why |
|---|---|---|
| **TypeScript** (strict mode) | Language for all three packages | One language end to end means domain types and validation are shared between frontend and backend. Strict mode catches null and type errors at compile time. |

## Frontend (`apps/web`)

| Technology | Role | Why |
|---|---|---|
| **React** | UI and document editor | Component model suits a complex editor; large ecosystem; required by react-pdf. |
| **Vite** | Dev server and build | Fast startup and hot reload; first-class TypeScript; uses Vitest for tests. |
| **Tailwind CSS** | Styling of the app UI | Consistent spacing and colors without separate stylesheets. (CV styling is done by the PDF adapter, not Tailwind.) |
| **React `useReducer`** | Editor state | Fits the Command pattern: commands are dispatched to a reducer that owns the history. No global state library needed. |
| **TanStack Query** **(added)** | Server state: fetching, caching, autosave mutations | Handles loading, error, retry and cache invalidation, which would otherwise be hand-written in many places. |
| **React Router** **(added)** | Routing | Standard; supports per-route error boundaries. |
| **dnd-kit** **(added)** | Drag-and-drop section reordering | Accessible (keyboard support), lightweight, actively maintained. |
| **Radix UI** **(added)** | Unstyled, accessible primitives (dialog, menu, tabs, tooltip) | Accessibility handled correctly; styled with our own tokens. See [ui-design.md](../product/ui-design.md#components). |
| **cmdk** **(added)** | Command palette (`⌘K`) | Small, accessible, purpose-built. |
| **Lucide** **(added)** | Icons | Consistent thin-stroke set that matches the "Paper & Ink" style. |
| **Fontsource** **(added)** | Self-hosted Instrument Serif, Geist, Geist Mono | No third-party font requests; versioned with the app. |
| **React Hook Form** **(added)** | Profile and auth forms | Works directly with Zod schemas, so forms reuse `core` validation. |

## PDF

| Technology | Role | Why |
|---|---|---|
| **@react-pdf/renderer** | PDF preview and export, in the browser | Produces real PDFs (selectable text, true page breaks) from React components. The same output serves both preview and download, so they cannot differ. Wrapped behind an [Adapter](../design-patterns/adapter.md) so it can be replaced. See [ADR-0004](../decisions/0004-client-side-pdf-rendering.md). |

## Backend (`apps/api`)

| Technology | Role | Why |
|---|---|---|
| **Node.js** | Runtime | Same language as the frontend. |
| **NestJS** | REST API framework | Modules, dependency injection and guards give the backend a clear, testable structure out of the box. |
| **@nestjs/jwt** **(added)** | Authentication | Signs and verifies JWTs, the official NestJS package for it. See [ADR-0006](../decisions/0006-simple-jwt-auth.md). |
| **bcryptjs** **(added)** | Password hashing | bcrypt: slow-by-design hashing, the established choice for passwords. The pure-JavaScript implementation needs no native build. |
| **@nestjs/swagger** **(added)** | Generated API docs at `/api/docs` | Keeps the endpoint reference in sync with the code automatically. |

## Data

| Technology | Role | Why |
|---|---|---|
| **PostgreSQL** | Database | Relational integrity for users, documents and revisions, plus **JSONB** for document content and snapshots ([ADR-0002](../decisions/0002-jsonb-document-content.md)). |
| **Prisma ORM** | Data access and migrations | Type-safe queries generated from one schema file; versioned migrations. |

## Shared domain (`packages/core`)

| Technology | Role | Why |
|---|---|---|
| **Zod** **(added)** | Schemas for profile and document data | One definition yields both the TypeScript type and the runtime validator, used by web forms, the API and JSON Resume import. |

## Testing

| Technology | Role | Why |
|---|---|---|
| **Vitest** | Tests for `core` and `web` | Native to Vite, fast, Jest-compatible API. |
| **React Testing Library** **(added)** | Component tests | Tests behaviour the way a user interacts, not implementation details. |
| **Jest** + **Supertest** | Tests for `api` | NestJS's default test setup; Supertest for HTTP-level tests. |
| **Playwright** **(added)** | End-to-end tests in `e2e/` | Drives a real browser against the real API and database, which the PDF preview, downloads and dialogs need; locators by role and label, like React Testing Library. |
| **axe-core** **(added)** | Accessibility checks in the end-to-end tests | Finds WCAG violations (contrast, landmarks, names) that tests of behaviour miss. |

## Tooling and infrastructure

| Technology | Role | Why |
|---|---|---|
| **pnpm workspaces** **(added)** | Monorepo package management | Links `core` into both apps without publishing it; fast, disk-efficient. See [ADR-0001](../decisions/0001-monorepo-with-shared-core.md). |
| **ESLint + Prettier** **(added)** | Linting and formatting | Enforces the rules in [code-quality.md](../code-quality.md) automatically, including module boundaries. |
| **Docker + Docker Compose** | Local PostgreSQL | Everyone gets the same database version with one command. |
| **GitHub Actions** **(added)** | CI: lint, typecheck, test and end-to-end tests on every push | Keeps `main` always green. |
| **Git + GitHub** | Version control | — |
