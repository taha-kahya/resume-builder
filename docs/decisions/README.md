# Architecture Decision Records

Short records of significant decisions: the context, what was decided, and what follows from it. A decision is never edited after it is accepted. If it changes, a new ADR **supersedes** the old one, and the old one's status is updated to point to it.

## Index

| # | Decision | Status |
|---|---|---|
| [0001](0001-monorepo-with-shared-core.md) | Monorepo with a framework-free shared core | Accepted |
| [0002](0002-jsonb-document-content.md) | Store document content and revisions as JSONB | Accepted |
| [0003](0003-profile-copies-with-provenance.md) | Documents copy profile entries and track their source | Accepted |
| [0004](0004-client-side-pdf-rendering.md) | Render PDFs in the browser with @react-pdf/renderer | Accepted |
| [0005](0005-session-undo-vs-persisted-revisions.md) | Session-scoped undo, persisted revisions | Accepted |
| [0006](0006-simple-jwt-auth.md) | Simple email/password authentication with JWT | Accepted |

## Template

New ADRs copy this, take the next number, and are added to the index.

```markdown
# NNNN. Title in the imperative or as a statement

- **Status:** Proposed | Accepted | Superseded by [NNNN](…)
- **Date:** YYYY-MM-DD

## Context
What forces are at play? What problem needs a decision?

## Decision
What we decided, stated plainly.

## Alternatives considered
Each option and why it was not chosen.

## Consequences
What becomes easier, what becomes harder, what we must now do.
```
