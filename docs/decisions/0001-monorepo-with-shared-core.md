# 0001. Monorepo with a framework-free shared core

- **Status:** Accepted
- **Date:** 2026-12-12

## Context

The frontend and the backend both need the same domain knowledge: the shape of a document, validation rules, how cloning works, and the JSON Resume mapping. The design patterns are a primary deliverable, and they should be easy to find, read and unit-test, without a browser or a running server.

## Decision

One repository, managed with **pnpm workspaces**:

- `apps/web`: React frontend.
- `apps/api`: NestJS backend.
- `packages/core`: shared domain logic in **plain TypeScript**. Its only runtime dependencies are small, pure libraries such as Zod; it has no framework dependencies.

Dependency rules: `web → core`, `api → core`; `web` and `api` never import each other, and `core` imports neither. ESLint enforces this.

## Alternatives considered

- **Two separate repositories.** Shared code would have to be published or copied, and the two copies would drift apart.
- **Shared code inside one of the apps.** The other app would depend on a framework it doesn't use, and the boundaries would blur.
- **Nx or Turborepo.** Useful at a larger scale; for three packages, plain pnpm workspaces are enough with less tooling.

## Consequences

- Domain rules exist once, and the frontend and backend can't disagree about them.
- All six patterns live in (or are anchored in) `core`, where they're tested with fast unit tests.
- `core` must stay framework-free. That needs some discipline (for example, the react-pdf [Adapter](../design-patterns/adapter.md) lives in `web`, and only its target interface is in `core`).
- Changes that touch both `core` and an app can land in a single commit.
