# Memento

> **Intent:** Without violating encapsulation, capture and externalize an object's internal state so that the object can be **restored to this state later**.

## Problem in this application

Users need saved versions of a CV ("the one I sent to Spotify") that they can return to later, after closing the browser ([F9](../product/features.md#f9-drafts-and-version-history-)). A revision must restore **everything together**: content, section order, layout and theme.

The code that stores revisions (the API and the history panel) should not depend on the document's internal structure. When the document shape changes, revision storage must not have to change too.

## Participants

| GoF role | Our class | Responsibility |
|---|---|---|
| **Originator** | `ResumeDocument` | Creates a memento of its current state (`createMemento`) and restores from one (`restore`) |
| **Memento** | `DocumentMemento` | Immutable snapshot. Exposes only metadata (`kind`, `label`, `createdAt`); the state itself is readable only by the originator |
| **Caretaker** | API `RevisionsService` (persistent store) and web `RevisionHistoryPanel` (lists and selects) | Keep mementos and hand them back, without inspecting or modifying their contents |

## Class diagram

```mermaid
classDiagram
    class ResumeDocument {
        -content: DocumentContent
        +createMemento(kind, label?) DocumentMemento
        +restore(memento: DocumentMemento) ResumeDocument
    }
    class DocumentMemento {
        +kind: MANUAL | AUTO
        +label: string | undefined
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
    O-->>P: createMemento(MANUAL, label)
    P->>S: POST /documents/:id/revisions (serialized)

    U->>P: Restore that revision
    P->>S: GET /documents/:id/revisions/:revId
    S-->>P: record → DocumentMemento.deserialize
    P->>H: execute(RestoreRevisionCommand(current, memento))
    Note over H: restore uses originator.restore(memento),<br/>and is undoable like any other edit
```

## Design details

- **Encapsulation.** The snapshot lives in an ECMAScript private field (`#state`). Only `ResumeDocument`, in the same module, can read it, through an accessor that is **not exported** from `core`'s public API. Every other module sees the memento as an opaque value with metadata.
- **Deep immutability.** The snapshot is deep-copied and frozen when it is created, so later edits can never change a saved revision.
- **Persistence.** Revisions must survive between sessions, so a memento can be `serialize()`d to a `MementoRecord`. The API stores the record's snapshot as JSONB and validates it against the schema, but never interprets it.
- **Automatic mementos** are created before risky operations (restoring a revision, applying profile updates). Only the latest 20 automatic ones per document are kept; manual ones are kept until deleted.
- **Restore is a command.** `RestoreRevisionCommand` stores the current content as `before` and the memento state as `after`, so a restore can be undone ([Command](command.md)).

## Code location and tests *(planned)*

| What | Where |
|---|---|
| Originator, memento | `packages/core/src/document/` |
| Persistent caretaker | `apps/api/src/revisions/` |
| UI caretaker | `apps/web/src/features/editor/history/` |

Tests:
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
