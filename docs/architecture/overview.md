# Architecture overview

How the system is put together: the three packages, the dependency rules between them, and the main flows through the system. Deeper detail is in [frontend.md](frontend.md), [backend.md](backend.md) and [data-model.md](data-model.md).

## System context

```mermaid
flowchart LR
    user([User])
    subgraph browser[Browser]
        web["Web app<br/>React + Vite"]
        pdf["PDF renderer<br/>@react-pdf/renderer"]
    end
    api["REST API<br/>NestJS"]
    db[(PostgreSQL)]

    user --> web
    web -- "JSON over HTTPS<br/>Bearer JWT" --> api
    web --> pdf
    api -- Prisma --> db
```

- The **web app** holds the editor, runs undo/redo, validation and layout in the browser, and renders the preview and the PDF locally.
- The **API** owns persistence, authentication and authorization, and re-validates everything it receives.
- **PDFs are never generated on the server** (see [ADR-0004](../decisions/0004-client-side-pdf-rendering.md)).

## Monorepo layout

A pnpm workspace with two apps, one shared package and the end-to-end tests ([ADR-0001](../decisions/0001-monorepo-with-shared-core.md)):

```
resume-builder/
├── apps/
│   ├── web/                 React frontend
│   └── api/                 NestJS backend
├── packages/
│   └── core/                @resume-builder/core: shared, framework-free domain
├── e2e/                     Playwright tests of web and api together
├── docs/
├── compose.yaml             PostgreSQL for local development
├── pnpm-workspace.yaml
└── package.json             workspace-wide scripts (lint, test, typecheck)
```

### Dependency rules

```mermaid
flowchart TD
    web[apps/web] --> core[packages/core]
    api[apps/api] --> core
    web -. "HTTP only" .-> api
```

1. `core` depends on **nothing** in this repo, and on no framework (no React, NestJS, Prisma or react-pdf). Only small, pure libraries such as Zod.
2. `web` and `api` depend on `core`, **never on each other**. They share types through `core`, and talk to each other only over HTTP.
3. The project's ESLint config enforces these rules (see [code-quality.md](../code-quality.md#module-boundaries)).

## What lives in `packages/core`

Domain logic that both sides need, or that should be tested without any framework:

| Module | Contents | Pattern |
|---|---|---|
| `model/` | Zod schemas and types: profile, document content, sections, entries, theme, application context | — |
| `document/` | `ResumeDocument` aggregate: cloning, mementos | [Prototype](../design-patterns/prototype.md), [Memento](../design-patterns/memento.md) |
| `editor/` | `Command` interface, concrete commands, `CommandHistory` | [Command](../design-patterns/command.md) |
| `validation/` | Validation handlers and chain builder | [Chain of Responsibility](../design-patterns/chain-of-responsibility.md) |
| `layout/` | `LayoutStrategy`, concrete layouts, `RenderTree` types | [Strategy](../design-patterns/strategy.md) |
| `rendering/` | `DocumentRenderer` target interface, placeholder resolution | [Adapter](../design-patterns/adapter.md) (target side) |
| `profile-sync/` | Detects and applies profile updates | — |
| `json-resume/` | JSON Resume ↔ profile mapping | — |

## Main flows

### Editing a document

```mermaid
sequenceDiagram
    actor U as User
    participant E as Editor (web)
    participant H as CommandHistory (core)
    participant P as Preview pipeline (web)
    participant A as API

    U->>E: types in a field
    E->>H: execute(UpdateFieldCommand)
    H-->>E: new document state
    E->>P: state changed (debounced ~400 ms)
    P->>P: resolve placeholders → layout strategy → PDF adapter
    E->>A: PUT /documents/:id (debounced autosave)
    A->>A: validate schema, check ownership
    A-->>E: 200 + updatedAt
```

### Rendering (preview and export)

The preview and the export use one pipeline, so they can never differ:

```mermaid
flowchart LR
    doc[DocumentContent] --> ph[resolvePlaceholders]
    ph --> strat["LayoutStrategy.arrange<br/>(single / two-column)"]
    strat --> tree[RenderTree]
    tree --> adapter[ReactPdfAdapter]
    adapter --> view[Preview pane]
    adapter --> blob[PDF Blob → download]
```

### Saving and restoring a revision

```mermaid
sequenceDiagram
    actor U as User
    participant E as Editor (web)
    participant A as API
    participant DB as PostgreSQL

    U->>E: Save version "Sent to Spotify"
    E->>E: document.createMemento(label)
    E->>A: POST /documents/:id/revisions
    A->>DB: INSERT Revision (snapshot JSONB)

    U->>E: Restore revision
    E->>A: GET /documents/:id/revisions/:revId
    A-->>E: snapshot
    E->>E: execute(RestoreRevisionCommand)  (undoable)
```

## Cross-cutting concerns

| Concern | Approach |
|---|---|
| **Validation of input** | Zod schemas from `core` are used by the web forms and by the API (through a NestJS pipe). The API never trusts the client. |
| **Authorization** | Every query is scoped by the authenticated user's id at the repository level. See [backend.md](backend.md#authorization). |
| **Error handling** | API: one global exception filter turns domain errors into consistent JSON errors. Web: TanStack Query error states plus an error boundary per route. |
| **Concurrency** | Saves send the `updatedAt` they started from; the API rejects stale writes with *409* (optimistic locking), e.g. when the same CV is open in two tabs. |
| **Schema evolution** | Document content carries a `schemaVersion`; `core` provides migrations from older versions. |
| **Configuration** | Environment variables, validated at startup (the API fails fast if any are missing). |
