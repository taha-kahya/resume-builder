# 0002. Store document content and revisions as JSONB

- **Status:** Accepted
- **Date:** 2026-12-12

## Context

A document is a nested, ordered structure: sections of several kinds, entries with highlight lists, a layout and a theme. It is always loaded and saved **as a whole** by the editor, and revisions are full snapshots of it. We never query across documents by, say, an entry's company name.

## Decision

- `Document.content` and `Revision.snapshot` are **PostgreSQL JSONB** columns holding a `DocumentContent` value.
- The structure is defined and validated by **Zod schemas in `core`**, on every write in the API and on load in the web app.
- Content carries a `schemaVersion`; `core` provides migrations for older versions.
- Things with their own identity, ownership or querying needs stay relational: `User`, `Profile`, `ProfileEntry` (needs per-entry `version`), `Document` metadata and `Revision` metadata.

## Alternatives considered

- **Fully normalized tables** (`DocumentSection`, `DocumentEntry`, `Highlight`…). Saving a document becomes a diff-and-update across many tables, snapshots need copies of every table, and reordering means renumbering rows. A lot of complexity for no query benefit.
- **A document database such as MongoDB.** Gives up relational integrity for users and revisions, and adds a second database.

## Consequences

- Saving and loading are one row each; a revision is one insert.
- The database doesn't enforce the content's structure. The Zod schemas are the guard, which is why validation on write is mandatory.
- Schema changes to content need a `schemaVersion` bump and a migration function, not a SQL migration.
- Cross-document queries over content are awkward, which is acceptable because there are none in scope.
