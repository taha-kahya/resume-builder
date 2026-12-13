# Data model

The database schema, the JSON shape of a document's content, and the two mechanisms built on top of them: profile sync and placeholders. Schemas are defined once, as Zod schemas in `packages/core/src/model`; the Prisma schema stores them.

## Database schema

Relational tables for things with identity and ownership. **JSONB** for a document's content and for revision snapshots, which are always read and written whole ([ADR-0002](../decisions/0002-jsonb-document-content.md)).

```mermaid
erDiagram
    User ||--o| Profile : has
    Profile ||--o{ ProfileEntry : contains
    User ||--o{ Document : owns
    Document ||--o{ Revision : "has history"

    User {
        uuid id PK
        string email UK
        string passwordHash
        datetime createdAt
        datetime updatedAt
    }
    Profile {
        uuid id PK
        uuid userId FK,UK
        jsonb personal "PersonalInfo"
        int personalVersion
        datetime updatedAt
    }
    ProfileEntry {
        uuid id PK
        uuid profileId FK
        enum kind "EDUCATION | EXPERIENCE | PROJECT | SKILL_GROUP"
        jsonb data "validated by kind"
        int position "order within kind"
        int version "increments on every edit"
        datetime createdAt
        datetime updatedAt
    }
    Document {
        uuid id PK
        uuid userId FK
        string title
        jsonb content "DocumentContent"
        int version "optimistic locking"
        datetime createdAt
        datetime updatedAt
    }
    Revision {
        uuid id PK
        uuid documentId FK
        enum kind "MANUAL | AUTO"
        string label "nullable"
        jsonb snapshot "DocumentContent"
        datetime createdAt
    }
```

**Notes**
- Profile entries are rows, not one JSON blob, because each one needs its own id and `version` for [profile sync](#profile-sync) and its own `position` for ordering.
- An entry's `data` is JSONB checked against the Zod schema for its `kind`. This avoids four near-identical tables while staying type-safe in code.
- Deleting a user cascades to their profile, documents and revisions. Deleting a document cascades to its revisions.
- A document's `version` increments on every save. A save names the version it replaces and is rejected if another save came first (optimistic locking), so two tabs can't silently overwrite each other.
- Indexes: `Document(userId, updatedAt desc)` for the dashboard; `Revision(documentId, createdAt desc)` for the history panel.

## Document content

The `content` column, and every revision `snapshot`, holds one `DocumentContent` value. It captures **everything a revision must restore**: content, section order, layout and theme.

```ts
// packages/core/src/model/document-content.ts. Simplified; the Zod schemas are the source of truth.

interface DocumentContent {
  schemaVersion: 1;
  application: ApplicationContext;
  personal: DocumentPersonal;
  sections: Section[];                   // array order = display order
  layout: { id: LayoutId };              // 'single-column' | 'two-column'
  theme: Theme;
}

interface ApplicationContext {           // empty strings when not set
  company: string;
  role: string;
  notes: string;
}

type Section =
  | { id: SectionId; kind: 'summary';    title: string; visible: boolean; text: string }
  | { id: SectionId; kind: 'education';  title: string; visible: boolean; entries: DocumentEntry<Education>[] }
  | { id: SectionId; kind: 'experience'; title: string; visible: boolean; entries: DocumentEntry<Experience>[] }
  | { id: SectionId; kind: 'projects';   title: string; visible: boolean; entries: DocumentEntry<Project>[] }
  | { id: SectionId; kind: 'skills';     title: string; visible: boolean; entries: DocumentEntry<SkillGroup>[] };

interface DocumentEntry<T> {
  id: EntryId;
  data: T;
  source: { profileEntryId: ProfileEntryId; version: number } | null;   // provenance
  overriddenFields: (keyof T)[];                                       // edited in this document
}

interface DocumentPersonal {
  data: PersonalInfo;
  source: { version: number } | null;    // the profile's personalVersion when copied
  overriddenFields: (keyof PersonalInfo)[];
}

interface Theme {
  fontFamily: FontId;                    // from a fixed, registered set
  accentColor: string;                   // hex
  baseFontSize: number;                  // 9–12 pt, in half points
  spacing: 'compact' | 'normal' | 'relaxed';
}
```

**Design notes**
- `Section` is a **discriminated union** on `kind`. Code that handles sections uses an exhaustive `switch`, so adding a new kind is a compile error until every case handles it.
- Ids and dates are **branded** strings (`SectionId`, `EntryId`, `YearMonth`…), so they can't be mixed up at compile time.
- Dates are stored as `YYYY-MM` strings (CVs rarely need days), in a `period: { start, end }` with `end: 'present'` allowed for ongoing items. Either end may be `null` while the user is editing.
- Text fields may be empty: missing required values are reported by [validation](../design-patterns/chain-of-responsibility.md), not rejected by the schema, so a half-finished CV can still be saved. Lengths are bounded.
- Section and entry ids must be unique within a document.
- `schemaVersion` lets `core` migrate older stored content when the shape changes.

## Profile sync

How a document entry is copied from the profile and later brought up to date ([F10](../product/features.md#f10-profile-based-updates-), [ADR-0003](../decisions/0003-profile-copies-with-provenance.md)).

**Copying.** When an entry is added to a document from the profile, the document gets a full copy of the `data`, plus `source = { profileEntryId, version }` recording which version was copied. `overriddenFields` starts empty.

**Overriding.** When the user edits a field of that entry inside the document, the field name is added to `overriddenFields`. (This is done by the edit command, so it is undone together with the edit.)

**Detecting updates.** `detectProfileUpdates(content, profile)` in `core/profile-sync` compares the personal details and every sourced entry with the profile:

| Situation | Result |
|---|---|
| `profileEntry.version == source.version` | up to date, nothing to show |
| `profileEntry.version > source.version` and some values differ | *pending*: the differing fields, each with its current and incoming value and marked *overridden* or not |
| newer version, but every value already matches | nothing to show |
| profile entry no longer exists | *orphaned*; the entry is left alone |

Values are compared, not edits, since the profile keeps no history: an overridden field that differs is listed even if the profile didn't change it, and only the user can tell whether their edit should win. That is why overridden fields start unselected (`preselectedFields`).

**Applying.** The user picks fields in the review dialog. `ApplyProfileUpdatesCommand` writes the selected values and removes them from `overriddenFields`, and sets `source.version` of every reviewed part to the profile's current version, so applying with nothing selected dismisses the updates. Unselected fields are never touched. It is one undoable command, and an automatic revision is saved before it runs.

```mermaid
stateDiagram-v2
    [*] --> InSync: copied from profile
    InSync --> Behind: profile entry edited
    InSync --> Overridden: field edited in document
    Overridden --> Behind: profile entry edited
    Behind --> InSync: updates applied
    Behind --> Orphaned: profile entry deleted
    InSync --> Orphaned: profile entry deleted
```

The same mechanism applies to `personal` (versioned by `Profile.personalVersion`).

## Placeholders

([F4](../product/features.md#f4-application-context-))

- Syntax: `{{key}}`, where `key` is `company` or `role`. Whitespace inside the braces is allowed: `{{ company }}`.
- **Stored raw**, so the same text works for any application context. Resolved only during rendering, by `resolvePlaceholders(content)` in `core/rendering`, before the layout strategy runs. It replaces placeholders in every text of the CV (personal details, section titles, the summary and entry fields) and returns `ResolvedContent`, the only type a layout accepts. `findPlaceholders(text)` lists them for validation.
- Unknown keys and keys with no value are left visible in the output and reported by the placeholder validation handler. The user sees the problem rather than a silently blank space.

## JSON Resume mapping

([F13](../product/features.md#f13-json-resume-import--export-))

`core/json-resume` maps a profile to and from [JSON Resume](https://jsonresume.org/schema). Each entry kind has one mapping object that converts both ways and names its fields in the file, so import problems point into the file.

| JSON Resume | Profile |
|---|---|
| `basics`: `name`, `label`, `email`, `phone` | `personal`: `fullName`, `headline`, `email`, `phone` |
| `basics.location`: `city`, `region`, `countryCode` | `location`, joined with ", " (the street address only when there are no parts); exported as city and region, split at the first ", " |
| `basics.url`, `basics.profiles[]` (`network`, `url`) | `links`: the website as "Website", then each profile that has a URL; exported as profiles |
| `work[]`: `name`, `position`, `location`, `highlights` | `EXPERIENCE`: `company`, `position`, `location`, `highlights` |
| `education[]`: `institution`, `studyType`, `area`, `score`, `courses` | `EDUCATION`: `institution`, `degree`, `field`, `gpa`, `highlights` |
| `projects[]`: `name`, `roles`, `url`, `description`, `highlights`, `keywords` | `PROJECT`: `name`, `role` (roles joined with ", "), `url`, `description`, `highlights`, `technologies` |
| `skills[]`: `name`, `keywords` | `SKILL_GROUP`: `name`, `skills` |
| `startDate`, `endDate` | `period`: `YYYY-MM-DD` and `YYYY-MM` become `YYYY-MM`, a year alone becomes its January; a missing end after a start means *present*. Exports leave out an open end. |
| anything else (`basics.summary`, `work[].summary`, `awards`, `languages`…) | not imported; listed in the import preview as skipped |

**Import** (`parseJsonResume`) checks the file and every mapped value against the profile schemas, and returns either the whole import or every problem with its path (`work[1].startDate: must be a YYYY-MM date`), so a file is never imported in part. Entries are appended. Personal details never overwrite: `fillPersonalInfo` fills only empty fields and adds links whose URL isn't there yet.

**Export** (`toJsonResume`) writes the profile in profile order and leaves out empty fields. Importing an export into an empty profile gives the same profile, with one exception the format can't express: a period with a start and no end yet comes back as ongoing (*present*).
