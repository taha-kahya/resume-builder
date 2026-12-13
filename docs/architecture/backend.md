# Backend

Structure of `apps/api` *(planned)*: modules, layering, authentication, authorization, and the REST endpoint reference.

## Modules

```mermaid
flowchart TD
    app[AppModule]
    app --> config[ConfigModule]
    app --> prisma[PrismaModule]
    app --> auth[AuthModule]
    app --> users[UsersModule]
    app --> profile[ProfileModule]
    app --> documents[DocumentsModule]
    app --> revisions[RevisionsModule]
    auth --> users
    revisions --> documents
```

| Module | Responsibility |
|---|---|
| `ConfigModule` | Loads and validates environment variables at startup |
| `PrismaModule` | Provides the Prisma client |
| `AuthModule` | Register, login, JWT strategy, `JwtAuthGuard`, `@CurrentUser()` decorator |
| `UsersModule` | User lookup and creation (used by auth) |
| `ProfileModule` | Personal details, profile entries, ordering (`ProfileService`); JSON Resume import/export (`JsonResumeService`), sharing the profile repository |
| `DocumentsModule` | Document CRUD, duplication, validation endpoint |
| `RevisionsModule` | Saving, listing and fetching revisions; pruning automatic revisions |

## Layering

Each feature module follows the same three layers:

```
Controller  → HTTP only: routes, parsing, status codes, Swagger annotations
Service     → use cases and business rules; calls core for domain logic
Repository  → the only layer that touches Prisma; every query is scoped by userId
```

- **Controllers stay thin.** No business logic, just parse, call the service and return.
- **Services don't know about HTTP.** They throw domain errors (`NotFoundError`, `StaleWriteError`…), and one global exception filter maps them to HTTP status codes.
- **Repositories hide Prisma**, so services can be unit-tested with in-memory fakes and the ORM stays in one place.
- **Domain logic comes from `core`.** For example, `DocumentsService.duplicate` loads a record and calls `ResumeDocument.clone()`. The API never reimplements domain rules.

## Request validation

A `ZodValidationPipe` validates request bodies with the schemas from `core`. Invalid input gets a *400* listing every problem. Stored content is checked with the same schemas, so the database never holds a document the frontend couldn't load.

## Authentication

([ADR-0006](../decisions/0006-simple-jwt-auth.md))

- `POST /auth/register` hashes the password with bcrypt and creates the user and an empty profile in one transaction. Emails are stored lowercased, so they are unique regardless of case.
- `POST /auth/login` checks the password. Both return `{ accessToken }`, a JWT signed with `JWT_SECRET` containing `{ sub: userId }`, valid for `JWT_EXPIRES_IN` (24 hours by default). Registering logs the user in directly.
- Clients send `Authorization: Bearer <token>`. `JwtAuthGuard` is **global**; public routes opt out with `@Public()`, so a new endpoint is protected by default.
- Login failures return the same message for "unknown email" and "wrong password", and take the same time: an unknown email is still checked against a dummy hash.

## Authorization

Every repository method that reads or writes user data takes the `userId` and includes it in the `where` clause, for example `findFirst({ where: { id, userId } })`.

Saving a document puts the expected version in the same `where` clause (`update({ where: { id, userId, version } })`), so checking for a concurrent save and writing happen in one atomic statement. A document belonging to someone else therefore looks exactly like a missing one (*404*). There's no separate permission check that could be forgotten.

## Endpoints

All routes are prefixed with `/api`. The full request and response schemas are in the generated Swagger docs at `/api/docs` *(planned)*.

### Auth
| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | Create an account and get an access token (public) |
| POST | `/auth/login` | Get an access token (public) |
| GET | `/auth/me` | Current user |

### Profile
| Method | Path | Description |
|---|---|---|
| GET | `/profile` | Personal details + all entries |
| PUT | `/profile/personal` | Replace personal details (bumps `personalVersion` if anything changed) |
| POST | `/profile/entries` | Add an entry: `{ kind, data }`, appended after the others of its kind |
| PATCH | `/profile/entries/:id` | Edit some fields: `{ data: { …changed fields } }`. Unknown fields are rejected; `version` is bumped if anything changed |
| DELETE | `/profile/entries/:id` | Delete an entry; later entries of its kind move up |
| PUT | `/profile/entries/order` | Reorder entries of one kind: `{ kind, ids }`, where `ids` lists every entry of that kind exactly once |
| POST | `/profile/json-resume` | Import a JSON Resume file (the body is the file): entries are appended, empty personal details are filled in, nothing is overwritten. Returns `{ profile, skipped }`, where `skipped` lists the parts of the file a profile has no place for. An invalid file is a *400* listing every problem with its path in the file (`work[1].startDate`), and nothing is imported |
| GET | `/profile/json-resume` | Export the profile as JSON Resume |

### Documents
| Method | Path | Description |
|---|---|---|
| GET | `/documents` | List, most recently changed first (summary: id, title, company and role, layout, updatedAt; finding counts *planned*) |
| POST | `/documents` | Create: `{ title, layout?, profileEntryIds?, application? }`. Copies the personal details and the selected entries from the profile (`createDocumentContent` in `core`); an id not in the user's profile is a *400* |
| GET | `/documents/:id` | Full document |
| PUT | `/documents/:id` | Save `{ title, content, version }`, where `version` is the one the client last saw. Increments the version; *409 StaleWrite* if another save came first |
| DELETE | `/documents/:id` | Delete (with its revisions) |
| POST | `/documents/:id/duplicate` | Clone ([Prototype](../design-patterns/prototype.md)): the stored document clones itself and the copy, "Copy of …" with new ids, is saved as a new document at version 1, without revisions. *201* with the copy |
| GET | `/documents/:id/validation` | Run the validation chain ([Chain of Responsibility](../design-patterns/chain-of-responsibility.md)) on the stored document: `{ findings }`, each with a code, severity, message and the field it points at. The current time comes from an injected `Clock`, so date checks are testable |

### Revisions
| Method | Path | Description |
|---|---|---|
| GET | `/documents/:id/revisions` | List (metadata only: id, kind, label, createdAt) |
| POST | `/documents/:id/revisions` | Save a revision ([Memento](../design-patterns/memento.md)): `{ kind: MANUAL \| AUTO, label?, snapshot }`, where `snapshot` is a memento's content, validated against the document schema. The server sets `createdAt`. After an automatic one, only the newest 20 automatic revisions are kept |
| GET | `/documents/:id/revisions/:revisionId` | One revision including its snapshot: a memento record plus its id, which the client turns back into a `DocumentMemento` |
| DELETE | `/documents/:id/revisions/:revisionId` | Delete a revision |

Restoring is done in the client with an undoable command, followed by a normal `PUT /documents/:id`, so the server needs no restore endpoint.

### Error format

```json
{ "statusCode": 409, "error": "StaleWrite", "message": "The document was modified elsewhere." }
```

Services throw subclasses of `DomainError`, each with a *kind* (`invalid`, `unauthorized`, `not-found`, `conflict`) and a `code`. The global `DomainErrorFilter` maps the kind to the status code (400, 401, 404, 409) and the code to `error`. Validation failures from `ZodValidationPipe` use the same shape, plus every problem found:

```json
{
  "statusCode": 400,
  "error": "Validation",
  "message": "The request is invalid.",
  "issues": [{ "path": "email", "message": "Invalid email address" }]
}
```

Any other error becomes a plain *500* without internal details.

## Testing

| Level | Tool | Scope |
|---|---|---|
| Unit | Jest | Services with fake repositories |
| Integration | Jest + Supertest | Controllers through the full Nest app against a test PostgreSQL (Docker) |
| Authorization | Jest + Supertest | For each endpoint: user B cannot read or modify user A's data |
