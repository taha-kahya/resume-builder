# Command

> **Intent:** Encapsulate a request as an object, so that requests can be queued, logged and **undone**.

## Problem in this application

Users edit text, add and remove entries, reorder sections, and change the layout and theme, and **every one of these must be undoable and redoable** ([F8](../product/features.md#f8-undo-and-redo-)). Without a uniform abstraction, undo logic would be spread across every component that changes the document, and each new kind of edit would need its own special case.

Snapshotting the whole document on every keystroke would also work, but it makes undo granularity hard to control. The Command pattern gives each edit a name ("Edit position", "Move section"), and lets consecutive typing merge into one undo step.

## Participants

| GoF role | Our class | Responsibility |
|---|---|---|
| **Command** | `Command` interface | `execute(doc)`, `undo(doc)`, optional `mergeWith(next)` |
| **ConcreteCommand** | `UpdateFieldCommand`, `AddEntryCommand`, `RemoveEntryCommand`, `MoveSectionCommand`, `SetSectionVisibilityCommand`, `SetLayoutCommand`, `UpdateThemeCommand`, `SetApplicationContextCommand`, `ApplyProfileUpdatesCommand`, `RestoreRevisionCommand` | Each holds exactly the data needed to apply and reverse one change |
| **Receiver** | `DocumentContent` + pure operations in `core/document/operations` (`setField`, `insertEntry`, `moveSection`…) | The actual data changes; commands call these instead of manipulating JSON themselves |
| **Invoker** | `CommandHistory` | Executes commands and keeps the undo (`past`) and redo (`future`) stacks |
| **Client** | Editor UI components | Create commands from user actions and dispatch them to the reducer |

## Class diagram

```mermaid
classDiagram
    class Command {
        <<interface>>
        +label: string
        +execute(doc: DocumentContent) DocumentContent
        +undo(doc: DocumentContent) DocumentContent
        +mergeWith(next: Command) Command | undefined
    }
    class CommandHistory {
        -past: Command[]
        -future: Command[]
        -limit: number
        +execute(cmd, doc) HistoryResult
        +undo(doc) HistoryResult
        +redo(doc) HistoryResult
        +canUndo() boolean
        +canRedo() boolean
    }
    class UpdateFieldCommand {
        -path: FieldPath
        -before: unknown
        -after: unknown
        +create(doc, update)$ UpdateFieldCommand
        +mergeWith(next) Command | undefined
    }
    class MoveSectionCommand {
        -sectionId: string
        -fromIndex: number
        -toIndex: number
    }
    class SetLayoutCommand {
        -before: LayoutId
        -after: LayoutId
    }
    class PartUpdateCommand~K~ {
        <<abstract>>
        -part: K
        #change: before, after, fields, at
        +execute(doc) DocumentContent
        +undo(doc) DocumentContent
        +mergeWith(next) Command | undefined
        #withChange(change)* PartUpdateCommand
    }
    class UpdateThemeCommand {
        +create(doc, update)$ UpdateThemeCommand
    }
    class SetApplicationContextCommand {
        +create(doc, update)$ SetApplicationContextCommand
    }
    class RestoreRevisionCommand {
        -before: DocumentContent
        -after: DocumentContent
    }
    class ApplyProfileUpdatesCommand {
        -parts: PartSwap[]
        +create(doc, selection)$ ApplyProfileUpdatesCommand
    }
    class DocumentOperations {
        <<module>>
        +setField(doc, path, value)
        +moveSection(doc, from, to)
        +insertEntry(doc, sectionId, entry, index)
    }

    Command <|.. UpdateFieldCommand
    Command <|.. MoveSectionCommand
    Command <|.. SetLayoutCommand
    Command <|.. PartUpdateCommand
    PartUpdateCommand <|-- UpdateThemeCommand
    PartUpdateCommand <|-- SetApplicationContextCommand
    Command <|.. RestoreRevisionCommand
    Command <|.. ApplyProfileUpdatesCommand
    CommandHistory o-- Command : past / future
    UpdateFieldCommand ..> DocumentOperations
    MoveSectionCommand ..> DocumentOperations
```

(The other concrete commands follow the same shape and are omitted for readability.)

## Sequence: edit, undo, redo

```mermaid
sequenceDiagram
    participant UI as EntryForm (client)
    participant R as editorReducer
    participant H as CommandHistory (invoker)
    participant C as UpdateFieldCommand

    UI->>UI: UpdateFieldCommand.create(doc, { path, value: "Senior Engineer" })
    UI->>R: dispatch({ type: 'execute', command })
    R->>H: execute(command, doc)
    H->>C: execute(doc)
    C-->>H: newDoc
    H-->>R: { history', newDoc }

    UI->>R: dispatch({ type: 'undo' })
    R->>H: undo(newDoc)
    H->>C: undo(newDoc)
    C-->>H: doc
    H-->>R: { history'', doc }
```

## Design details

- **Immutable and pure.** `execute` and `undo` return a new `DocumentContent` and never mutate their input. `CommandHistory` is immutable too: each operation returns a new history. This fits `useReducer` naturally and makes every command trivial to unit-test.
- **Commands capture state when created.** `UpdateFieldCommand.create(doc, { path, value })` reads the current value as `before`, so a command is a self-contained, reversible fact.
- **Validated on creation.** `create` checks the new value against the schemas and throws `InvalidEditError` (with the problems in words for the user) before anything runs, so an invalid edit never enters the history.
- **One command for all text edits.** A `FieldPath` addresses a personal detail, a section's title or summary text, or an entry field, so `UpdateFieldCommand` handles all of them, and typing merges the same way everywhere.
- **Invalid edits fail fast.** The receiver operations validate every change against the schema and throw `InvalidEditError`; `CommandHistory` is then left unchanged.
- **Merging.** `UpdateFieldCommand.mergeWith(next)` returns a combined command when `next` edits the same field within one second. The result is `before` from the first command and `after` from the last. Typing a sentence is then one undo step, not forty. `SetApplicationContextCommand` and `UpdateThemeCommand` merge the same way when the same fields change again (typing a company name, dragging the color picker). Both extend the abstract `PartUpdateCommand`, which implements execute, undo and merging once for "some fields of one part of the document"; each subclass only validates its part, names the edit and rebuilds itself when merged (`withChange`), a small Template Method. Merging only happens between two consecutive *executes*: after an undo or redo, the next edit starts a new step, so undo never reverts more than the user expects.
- **Bounded history.** At most 100 commands are kept; the oldest are dropped.
- **Overrides are part of the command.** Editing a field of a sourced entry also records the field in `overriddenFields`, inside the same command. Undo therefore reverts both together (see [profile sync](../architecture/data-model.md#profile-sync)).
- **Profile updates are one command.** `ApplyProfileUpdatesCommand` takes the fields the user picked in the review: each gets the profile's value and loses its override, and every reviewed part records the profile's version. It keeps the values, overrides and versions from before, so one undo reverts the whole review.
- **Executing a new command clears `future`.** This is standard redo semantics.

## Code location and tests

| What | Where |
|---|---|
| `Command`, `CommandHistory` | [`command.ts`](../../packages/core/src/editor/command.ts), [`command-history.ts`](../../packages/core/src/editor/command-history.ts) |
| Concrete commands | [`update-field-command.ts`](../../packages/core/src/editor/update-field-command.ts), [`entry-commands.ts`](../../packages/core/src/editor/entry-commands.ts), [`section-commands.ts`](../../packages/core/src/editor/section-commands.ts), [`design-commands.ts`](../../packages/core/src/editor/design-commands.ts), [`set-application-context-command.ts`](../../packages/core/src/editor/set-application-context-command.ts), [`apply-profile-updates-command.ts`](../../packages/core/src/editor/apply-profile-updates-command.ts), [`restore-revision-command.ts`](../../packages/core/src/editor/restore-revision-command.ts) |
| `PartUpdateCommand` (Template Method base) | [`part-update-command.ts`](../../packages/core/src/editor/part-update-command.ts) |
| Receiver operations | [`document/operations/`](../../packages/core/src/document/operations/) |
| Invoker wiring (reducer, context) | [`features/editor/state/`](../../apps/web/src/features/editor/state/) |
| Clients | e.g. [`use-command-field.ts`](../../apps/web/src/features/editor/fields/use-command-field.ts), [`SortableSectionList.tsx`](../../apps/web/src/features/editor/panels/SortableSectionList.tsx), [`use-profile-updates.ts`](../../apps/web/src/features/editor/profile-sync/use-profile-updates.ts) |

Tests (Vitest, next to each file: `*-command.test.ts`, [`command-history.test.ts`](../../packages/core/src/editor/command-history.test.ts), [`editor-reducer.test.ts`](../../apps/web/src/features/editor/state/editor-reducer.test.ts)), for every concrete command:
- `undo(execute(doc))` deep-equals `doc`;
- `execute` does not mutate its input;
- history: undo/redo sequences, redo cleared after a new command, limit enforcement, merge behaviour.

## Trade-offs and alternatives

| Alternative | Why not |
|---|---|
| **Snapshot per change** (store the whole document after every edit) | Simple, but memory grows with document size, and it gives no names for history entries or control over grouping. We still use snapshots where they fit best: [Memento](memento.md) for saved revisions. |
| **Diff/patch library** (e.g. Immer patches) | Generic, but hides the domain. "Move section" becomes an opaque patch, and merging rules get harder. |
| **Mutable commands** (classic GoF, mutating the receiver) | Conflicts with React's immutable state model and makes tests order-dependent. |

**Cost:** one class per kind of edit. That's intentional: each class is small and named after a user action, and adding a new edit never changes existing ones (open/closed principle).
