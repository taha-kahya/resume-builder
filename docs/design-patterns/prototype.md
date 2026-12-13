# Prototype

> **Intent:** Specify the kinds of objects to create using a prototypical instance, and **create new objects by copying this prototype**.

## Problem in this application

Users duplicate a CV to tailor it for another application ([F12](../product/features.md#f12-document-duplication-)). The copy must keep content, layout, theme, application context and source links. But it needs a **new identity**: a new document id, new entry and section ids, a new title, and no history. Editing the copy must never affect the original, **including nested data** such as highlight lists.

A document is a deep, nested structure (sections → entries → highlight arrays) with a discriminated union of section kinds. If callers copied it field by field:
- every caller would need to know the full structure, and
- every new field added later would have to be remembered in each copy routine. Missing one causes shallow-copy bugs, where two documents share one array.

## Participants

| GoF role | Our class | Responsibility |
|---|---|---|
| **Prototype** | `Prototype<T>` interface | Declares `clone(): T` |
| **ConcretePrototype** | `ResumeDocument` | Knows how to copy itself correctly: deep copy plus identity reset |
| **Client** | API `DocumentsService.duplicate` | Asks the existing document to clone itself, then persists the result |

## Class diagram

```mermaid
classDiagram
    class Prototype~T~ {
        <<interface>>
        +clone() T
    }
    class ResumeDocument {
        +id: string
        +title: string
        +content: DocumentContent
        -newId: IdGenerator
        +clone() ResumeDocument
        +fromRecord(record, newId)$ ResumeDocument
        +toRecord() DocumentRecord
    }
    class IdGenerator {
        <<interface>>
        +next() string
    }
    class DocumentsService {
        <<client, api>>
        +duplicate(userId, documentId) DocumentRecord
    }

    Prototype~T~ <|.. ResumeDocument
    ResumeDocument --> IdGenerator
    DocumentsService ..> ResumeDocument : clone()
```

## Flow: duplicating a document

```mermaid
sequenceDiagram
    participant C as DocumentsController
    participant S as DocumentsService (client)
    participant R as DocumentsRepository
    participant D as ResumeDocument (prototype)

    C->>S: duplicate(userId, id)
    S->>R: findById(userId, id)
    R-->>S: record (or NotFound)
    S->>D: ResumeDocument.fromRecord(record, randomUUID)
    S->>D: clone()
    D-->>S: copy (new ids, "Copy of …")
    S->>R: create(userId, { id, title, content } of the copy)
    R-->>S: saved record
    Note over S: revisions are NOT copied
```

## What `clone()` does

| Part of the document | In the copy |
|---|---|
| Content, section order, layout, theme | deep-copied (parsing with the document schema returns a deep copy) |
| Application context | copied (the user typically changes it next) |
| Source links (`source`, `overriddenFields`) | copied, so the copy can receive profile updates too |
| Document id, section ids, entry ids | **new**, from the injected `IdGenerator` |
| Title | `Copy of <title>`, shortened with "…" if it would exceed the title limit |
| Revisions, command history | **not copied**; the copy is a new document with no history |

`IdGenerator` is injected through `fromRecord`, so tests can use predictable ids (`sequentialIds()` from `core/testing`). Production uses `crypto.randomUUID()`. It is a constructor dependency rather than a `clone` argument, so `clone()` keeps the GoF signature of `Prototype<T>`.

Ids are reassigned by `withNewIds(content, newId)`, the one place that knows where ids live in the content.

## Code location and tests

`Prototype<T>` and `ResumeDocument.clone` are implemented in `core`, and `POST /documents/:id/duplicate` uses them (`DocumentsService.duplicate`, the client). The copy keeps the id `clone` gave it. The dashboard and the editor both offer *Duplicate*; the editor waits until every change is saved, because the server copies what is stored, and then opens the copy.

| What | Where |
|---|---|
| `Prototype` | [`prototype.ts`](../../packages/core/src/document/prototype.ts) |
| `ResumeDocument.clone` | [`resume-document.ts`](../../packages/core/src/document/resume-document.ts), with [`with-new-ids.ts`](../../packages/core/src/document/with-new-ids.ts) |
| Client | `DocumentsService.duplicate` in [`documents.service.ts`](../../apps/api/src/documents/documents.service.ts) |
| UI | [`DuplicateButton.tsx`](../../apps/web/src/features/editor/DuplicateButton.tsx), [`DocumentCard.tsx`](../../apps/web/src/features/documents/DocumentCard.tsx) |

Tests ([`resume-document-clone.test.ts`](../../packages/core/src/document/resume-document-clone.test.ts), [`documents.int-spec.ts`](../../apps/api/src/documents/documents.int-spec.ts), [`documents-ownership.int-spec.ts`](../../apps/api/src/documents/documents-ownership.int-spec.ts)):
- the clone deep-equals the original except for ids and title;
- **independence:** mutating a nested array in the clone doesn't change the original (guards against shallow copies);
- all ids in the clone are new and unique;
- API: duplicating another user's document returns 404; the duplicate has zero revisions.

## Trade-offs and alternatives

| Alternative | Why not |
|---|---|
| **Client copies fields** (`create({ ...doc })`) | Spread is shallow. Nested arrays end up shared, and every caller needs to know the structure. |
| **Re-create from the profile** | Would lose everything the user tailored in the document. |
| **Database-level copy** (`INSERT … SELECT`) | Can't regenerate the ids nested inside the JSON, and puts domain rules into SQL. |

**Cost:** `clone()` has to be kept up to date when identity-bearing fields are added. That's deliberate: there is exactly **one** place to update, and the independence tests catch any mistake.
