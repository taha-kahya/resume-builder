# Design patterns

The six Gang of Four patterns at the core of the design: what each solves, where it lives, and how they work together. Each pattern has its own document with the same sections, so they are easy to compare.

## Summary

| Pattern | Category | Problem it solves here | Feature | Lives in *(planned)* |
|---|---|---|---|---|
| [Command](command.md) | Behavioral | Every edit must be undoable and redoable | [F8](../product/features.md#f8-undo-and-redo-) | `core/editor` |
| [Memento](memento.md) | Behavioral | Capture and restore whole document states without exposing internals | [F9](../product/features.md#f9-drafts-and-version-history-) | `core/document` (+ API as caretaker) |
| [Prototype](prototype.md) | Creational | Copy a deeply nested document correctly, with a new identity | [F12](../product/features.md#f12-document-duplication-) | `core/document` |
| [Strategy](strategy.md) | Behavioral | Switch layouts without touching content | [F5](../product/features.md#f5-templates-and-customization-) | `core/layout` |
| [Adapter](adapter.md) | Structural | Keep the PDF library out of the domain model | [F6](../product/features.md#f6-live-preview-), [F7](../product/features.md#f7-pdf-export-) | target in `core/rendering`, adapter in `web/features/rendering` |
| [Chain of Responsibility](chain-of-responsibility.md) | Behavioral | Run independent validation checks in a configurable order | [F11](../product/features.md#f11-validation-) | `core/validation` |

## How they work together

```mermaid
flowchart TB
    subgraph edit[Editing]
        cmd["Command<br/>every change is a command"]
        hist[CommandHistory<br/>undo / redo]
        cmd --> hist
    end

    subgraph persist[History and copies]
        mem["Memento<br/>revisions"]
        proto["Prototype<br/>duplicate"]
    end

    subgraph out[Output]
        strat["Strategy<br/>layout"]
        adapt["Adapter<br/>react-pdf"]
        strat -- RenderTree --> adapt
    end

    cor["Chain of Responsibility<br/>validation"]

    hist -- current document --> strat
    hist -- current document --> cor
    mem -- "restore = RestoreRevisionCommand" --> cmd
    proto -- "copy starts with empty history<br/>and no revisions" --> hist
    cor -- "runs before export" --> adapt
```

**Interactions worth knowing**

- **Command × Memento.** These are two kinds of history at different scales ([ADR-0005](../decisions/0005-session-undo-vs-persisted-revisions.md)). Commands are fine-grained and kept for the session; mementos are whole-document snapshots stored in the database. Restoring a memento is itself a command (`RestoreRevisionCommand`), so a restore can be undone.
- **Command × Strategy.** Changing the layout is a command (`ChangeLayoutCommand`) that only swaps the layout id. The content stays untouched, which is exactly why Strategy makes switching lossless.
- **Prototype × Command and Memento.** A clone copies the document's *state*, but not its *history*. A duplicate starts with an empty command history and no revisions, because it is a new document.
- **Strategy → Adapter.** Strategies produce a layout-neutral `RenderTree`; the adapter is the only code that turns it into PDF-library calls. Layouts can be tested without the PDF library, and the PDF library can be replaced without touching layouts.
- **Chain of Responsibility → Adapter.** Export runs the validation chain before handing the tree to the adapter.

## Document template

Each pattern document uses these sections:

1. **Intent**: one sentence, in GoF terms.
2. **Problem in this application**: the concrete feature and why a simpler approach falls short.
3. **Participants**: GoF roles mapped to our classes.
4. **Class diagram**.
5. **Sequence / flow**, where it helps.
6. **Code location and tests**.
7. **Trade-offs and alternatives considered**.
