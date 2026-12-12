# 0005. Session-scoped undo, persisted revisions

- **Status:** Accepted
- **Date:** 2026-12-12

## Context

The proposal includes both **undo/redo** ([Command](../design-patterns/command.md)) and **restoring earlier revisions** ([Memento](../design-patterns/memento.md)). Both are "history", and without a clear rule they overlap: should undo survive a page reload? Is every undo step a revision?

## Decision

Two separate mechanisms, at different scales:

| | Undo / redo | Revisions |
|---|---|---|
| Pattern | Command | Memento |
| Granularity | One edit | Whole document |
| Lifetime | Current editing session (in memory) | Persistent (database) |
| Created | Automatically, on every edit | Manually ("Save version") and automatically before risky operations |
| Limit | 100 commands | 20 automatic; manual kept until deleted |

They connect in one place: **restoring a revision is a command**, so it can be undone within the session.

Autosave persists the *current* document; it does **not** create revisions.

## Alternatives considered

- **Persist the command history.** Commands would become a stored format that must stay compatible across versions; old histories would become a burden.
- **Make every autosave a revision.** Floods the history panel with near-identical entries, and the user's meaningful versions get lost.
- **Revisions only, no undo.** Too coarse for editing; users expect `Ctrl+Z`.

## Consequences

- A clear mental model: undo while editing, revisions over time.
- Commands remain a purely in-memory design, free to change.
- Reloading the page clears undo history. That's acceptable and expected; automatic revisions protect the risky operations.
