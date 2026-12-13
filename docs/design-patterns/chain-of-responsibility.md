# Chain of Responsibility

> **Intent:** Avoid coupling the sender of a request to its receiver by giving more than one object a chance to handle the request. **Chain the receiving objects** and pass the request along the chain.

## Problem in this application

Before export, a document is checked for several independent kinds of problems ([F11](../product/features.md#f11-validation-)): missing essential fields, unresolved placeholders, inconsistent dates and empty visible sections. More checks will follow.

A single `validate()` function with every rule inside would grow into a *long method / god function*, and adding a check would mean editing it each time. The checks also differ in when they apply. Some only make sense if the document is structurally valid, so the chain needs a way to **stop early**.

## Participants

| GoF role | Our class | Responsibility |
|---|---|---|
| **Handler** | `ValidationHandler` (abstract) | Holds the link to the next handler; `handle()` runs this handler's check and decides whether to pass the request on |
| **ConcreteHandler** | `SchemaHandler`, `RequiredFieldsHandler`, `PlaceholderHandler`, `DateConsistencyHandler`, `EmptySectionHandler` | One independent check each |
| **Client** | `buildValidationChain()`, called by the editor's findings panel, export and the API's validation endpoint | Assembles the chain and sends the document to its head |

## Class diagram

```mermaid
classDiagram
    class ValidationHandler {
        <<abstract>>
        -next: ValidationHandler | undefined
        +setNext(handler) ValidationHandler
        +handle(ctx, findings) Finding[]
        #check(ctx)* Finding[]
        #shouldContinue(findings) boolean
    }
    class SchemaHandler {
        #check(ctx) Finding[]
        #shouldContinue(findings) boolean
    }
    class RequiredFieldsHandler {
        #check(ctx) Finding[]
    }
    class PlaceholderHandler {
        #check(ctx) Finding[]
    }
    class DateConsistencyHandler {
        #check(ctx) Finding[]
    }
    class EmptySectionHandler {
        #check(ctx) Finding[]
    }
    class ValidationContext {
        +content: DocumentContent
        +now: Date
    }
    class Finding {
        +code: FindingCode
        +severity: error | warning
        +message: string
        +path: FieldPath | null
    }

    ValidationHandler <|-- SchemaHandler
    ValidationHandler <|-- RequiredFieldsHandler
    ValidationHandler <|-- PlaceholderHandler
    ValidationHandler <|-- DateConsistencyHandler
    ValidationHandler <|-- EmptySectionHandler
    ValidationHandler o-- ValidationHandler : next
    ValidationHandler ..> ValidationContext
    ValidationHandler ..> Finding
```

## The chain

```mermaid
flowchart LR
    doc([Document]) --> schema[SchemaHandler]
    schema -- "valid shape" --> req[RequiredFieldsHandler]
    schema -- "invalid shape:<br/>stop" --> out
    req --> ph[PlaceholderHandler]
    ph --> dates[DateConsistencyHandler]
    dates --> empty[EmptySectionHandler]
    empty --> out([Finding list])
```

```ts
// packages/core/src/validation/validation-handler.ts
abstract class ValidationHandler {
  private next: ValidationHandler | undefined;

  setNext(handler: ValidationHandler): ValidationHandler {
    this.next = handler;
    return handler;                      // allows a.setNext(b).setNext(c)
  }

  handle(context: ValidationContext, findings: readonly Finding[] = []): readonly Finding[] {
    const collected = [...findings, ...this.check(context)];
    return this.next !== undefined && this.shouldContinue(collected)
      ? this.next.handle(context, collected)
      : collected;
  }

  protected abstract check(context: ValidationContext): readonly Finding[];
  protected shouldContinue(_findings: readonly Finding[]): boolean { return true; }
}
```

## Design details

- **Collecting variant.** In the textbook form, the first handler that handles a request stops the chain. Here each handler **contributes** its findings and usually passes the request on, because users want to see every problem at once. The defining property of the pattern is kept: each handler decides whether the request continues. `SchemaHandler` stops the chain when the document's shape is invalid, so later handlers can safely assume a well-formed document.
- **The order is part of the design.** Structural checks come first, then content checks, then cosmetic warnings. Only `buildValidationChain()` knows the order.
- **Deterministic.** The current time is passed in through `ValidationContext.now`, never read with `new Date()` inside a handler, so date checks are testable.
- **Findings point at fields.** `path` is a `FieldPath` (the same type the editor's commands use), so the UI can jump straight to the field with the problem. It is `null` when no single field is at fault, such as a duplicate id.
- **Only what is printed is checked.** Content handlers skip hidden sections, which can't make the CV wrong. Required fields are a full name and an email, plus the fields that identify each entry (an experience's position and company, an education's institution and degree, a project's name, a skill group's name and skills).
- **Placeholders** are checked in every printed text. An unknown key such as `{{salary}}` and a known key whose application value is empty are both errors, because the placeholder would be printed as written. Each field gets one finding per placeholder, however often it appears there.
- **Dates.** An end before the start is an error. A start after the current month is only a warning: it may be a job that starts soon, but is often a typo. A future end is fine (an expected graduation). The current month is taken from `now` in UTC, so the server and the browser agree.
- **Empty sections** are a warning: a visible section with no entries, or a visible summary with no text, prints a heading over a blank space.
- **Why a schema check at all.** The editor's TypeScript types can't express lengths, formats or unique ids, so a document can break the schema while it is edited (the API would then refuse to save it). `SchemaHandler` reruns the document schema and turns each Zod issue into a finding, mapping the issue's path to the field it points into.
- **One chain everywhere.** The editor panel, the export dialog and `GET /documents/:id/validation` all use the same chain from `core`, so they can't disagree.

## Code location and tests

The chain, its five handlers and `validateDocument(content, now)` are implemented in `core`, the API serves them at `GET /documents/:id/validation`, and the editor shows them in its findings panel ([frontend](../architecture/frontend.md#validation)). Export uses the same findings: with errors, it asks before downloading.

| What | Where |
|---|---|
| Handler | [`validation-handler.ts`](../../packages/core/src/validation/validation-handler.ts) |
| Concrete handlers | [`schema-handler.ts`](../../packages/core/src/validation/schema-handler.ts), [`required-fields-handler.ts`](../../packages/core/src/validation/required-fields-handler.ts), [`placeholder-handler.ts`](../../packages/core/src/validation/placeholder-handler.ts), [`date-consistency-handler.ts`](../../packages/core/src/validation/date-consistency-handler.ts), [`empty-section-handler.ts`](../../packages/core/src/validation/empty-section-handler.ts) |
| Chain builder, `validateDocument` | [`validation-chain.ts`](../../packages/core/src/validation/validation-chain.ts) |
| `Finding` | [`finding.ts`](../../packages/core/src/validation/finding.ts) |
| Findings panel and field marks | [`features/editor/validation/`](../../apps/web/src/features/editor/validation/) |
| API endpoint | `GET /documents/:id/validation` in [`documents.controller.ts`](../../apps/api/src/documents/documents.controller.ts) |

Tests (next to each file in [`validation/`](../../packages/core/src/validation/), e.g. [`validation-chain.test.ts`](../../packages/core/src/validation/validation-chain.test.ts)):
- each handler on its own, with documents that do and don't trigger it;
- the chain: findings from all handlers are combined in order; `SchemaHandler` stops the chain on a malformed document;
- date edge cases: `present`, same month, future start date with a fixed `now`.

## Trade-offs and alternatives

| Alternative | Why not |
|---|---|
| **One big validate function** | Grows without bound; every new rule edits the same function. |
| **An array of validator functions in a loop** | Simpler, and would cover the "collect all" case. But no validator could stop the rest; the loop would need special cases. The chain keeps that decision inside each handler. |
| **Zod refinements for everything** | Fine for shape (`SchemaHandler` uses Zod), but business rules like placeholder resolution need context and produce warnings, not just pass/fail. |

**Cost:** a small class per rule plus a builder. Each rule is then independently readable, testable and reorderable.
