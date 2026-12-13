# Memento

> **Intent:** Without violating encapsulation, capture and externalize an object's internal state so that the object can be **restored to this state later**.

## Problem in this application

Users need saved versions of a CV ("the one I sent to Spotify") that they can return to later, after closing the browser ([F9](../product/features.md#f9-drafts-and-version-history-)). A revision must restore **everything together**: content, section order, layout and theme.

The code that stores revisions (the API and the history panel) should not depend on the document's internal structure. When the document shape changes, revision storage must not have to change too.

## Participants

| GoF role | Our class | Responsibility |
|---|---|---|
| **Originator** | `ResumeDocument` | Creates a memento of its current content (`createMemento`) and restores from one (`restore`) |
| **Memento** | `DocumentMemento` | Immutable snapshot. Exposes only metadata (`kind`, `label`, `createdAt`); the state itself is readable only by the originator |
| **Caretaker** | API `RevisionsService` (persistent store) and web `HistoryPanel` (lists and selects) | Keep mementos and hand them back, without inspecting or modifying their contents |

## Class diagram

```mermaid
classDiagram
    class ResumeDocument {
        -content: DocumentContent
        +createMemento(metadata) DocumentMemento
        +restore(memento: DocumentMemento) ResumeDocument
    }
    class DocumentMemento {
        +kind: MANUAL | AUTO
        +label: string | null
        +createdAt: Date
        -state: DocumentContent
        +serialize() MementoRecord
        +deserialize(record)$ DocumentMemento
    }
    class RevisionsService {
        <<caretaker, api>>
        +save(userId, documentId, record)
        +list(userId, documentId) RevisionSummary[]
        +get(userId, documentId, revisionId) MementoRecord
        -pruneAutomatic(documentId)
    }
    class RevisionHistoryPanel {
        <<caretaker, web>>
        +onRestore(memento)
    }

    ResumeDocument ..> DocumentMemento : creates / reads
    RevisionsService o-- DocumentMemento : stores records
    RevisionHistoryPanel o-- DocumentMemento : lists
```

## Sequence: save and restore

```mermaid
sequenceDiagram
    actor U as User
    participant O as ResumeDocument (originator)
    participant P as RevisionHistoryPanel (caretaker)
    participant S as RevisionsService (caretaker)
    participant H as CommandHistory

    U->>O: Save version "Sent to Spotify"
    O-->>P: createMemento({ kind: MANUAL, label, createdAt })
    P->>S: POST /documents/:id/revisions (serialized)

    U->>P: Restore that revision
    P->>S: GET /documents/:id/revisions/:revId
    S-->>P: record → DocumentMemento.deserialize
    P->>H: execute(RestoreRevisionCommand(current, memento))
    Note over H: restore uses originator.restore(memento),<br/>and is undoable like any other edit
```

## Design details

- **Encapsulation.** The snapshot lives in an ECMAScript private field (`#state`), which no code outside the class can read. The class's static initialization block hands out two functions, `captureMemento` and `mementoStateOf`, the only ways to create a memento and to read its state. `ResumeDocument` uses them; `core`'s public API does **not** export them. Every other module sees the memento as an opaque value with metadata (`kind`, `label`, `createdAt`).
- **Deep immutability.** The snapshot is parsed with the document schema, which validates it and returns a deep copy, and then frozen, so later edits can never change a saved revision.
- **What is restored.** The whole content (sections and their order, layout, theme, application context); not the title, which names the document rather than a version of it.
- **Persistence.** Revisions must survive between sessions, so a memento can be `serialize()`d to a `MementoRecord`. The API stores the record's snapshot as JSONB and validates it against the schema, but never interprets it.
- **Automatic mementos** are created before risky operations (restoring a revision, applying profile updates). Only the latest 20 automatic ones per document are kept; manual ones are kept until deleted.
- **Restore is a command.** `RestoreRevisionCommand` stores the current content as `before` and the memento state as `after`, so a restore can be undone ([Command](command.md)).

## Code location and tests

`DocumentMemento`, `ResumeDocument.createMemento`/`restore` and `RestoreRevisionCommand` are implemented in `core`, the API's `RevisionsService` stores them (`/documents/:id/revisions`), and the editor's history panel saves, previews and restores them ([frontend](../architecture/frontend.md#history)). Before a restore, and before applying profile updates ([frontend](../architecture/frontend.md#profile-updates)), the current content is saved as an automatic revision.

| What | Where |
|---|---|
| Originator | [`resume-document.ts`](../../packages/core/src/document/resume-document.ts) |
| Memento | [`document-memento.ts`](../../packages/core/src/document/document-memento.ts) |
| Restore command | [`restore-revision-command.ts`](../../packages/core/src/editor/restore-revision-command.ts) |
| Persistent caretaker | [`revisions.service.ts`](../../apps/api/src/revisions/revisions.service.ts) and its repository, in [`apps/api/src/revisions/`](../../apps/api/src/revisions/) |
| UI caretaker | [`features/editor/history/`](../../apps/web/src/features/editor/history/) ([`use-revisions.ts`](../../apps/web/src/features/editor/history/use-revisions.ts), [`use-revision-actions.ts`](../../apps/web/src/features/editor/history/use-revision-actions.ts), [`HistoryPanel.tsx`](../../apps/web/src/features/editor/history/HistoryPanel.tsx)) |

Tests ([`document-memento.test.ts`](../../packages/core/src/document/document-memento.test.ts), [`restore-revision-command.test.ts`](../../packages/core/src/editor/restore-revision-command.test.ts), [`revisions.int-spec.ts`](../../apps/api/src/revisions/revisions.int-spec.ts), [`revisions-ownership.int-spec.ts`](../../apps/api/src/revisions/revisions-ownership.int-spec.ts)):
- `restore(createMemento())` yields content deep-equal to the original;
- editing the document after creating a memento doesn't change the memento;
- `deserialize(serialize(m))` round-trips;
- API: pruning keeps the 20 newest automatic revisions and all manual ones; user B cannot list user A's revisions.

## Trade-offs and alternatives

| Alternative | Why not |
|---|---|
| **Replay the command history** to reach an old state | Commands are kept per session only. Rebuilding a state from months of operations is fragile and slow. |
| **Store diffs between revisions** | Smaller storage, but restoring needs a chain of diffs, and one corrupt diff breaks all later ones. CVs are small (a few KB), so full snapshots are cheap. |
| **Plain JSON copies without a memento type** | Works, but any code could read or alter revision internals. The memento type keeps that knowledge inside the originator. |

**Honest limitation:** once serialized, the snapshot is plain JSON in the database, so the encapsulation is enforced in the code, not in storage. That's the usual compromise for persistent mementos.
