# Code quality

The engineering rules for this codebase: principles, conventions, the code smells we actively avoid, and a checklist for every change. Where a rule can be checked automatically, it is enforced by tooling, not just written here.

## Principles

1. **Readable first.** Code is read far more often than it's written. Prefer clear names and simple control flow over cleverness.
2. **Single responsibility.** Each module, class and function has one reason to change. When a description needs "and", split it.
3. **Depend on abstractions at the boundaries.** Frameworks and libraries (React, NestJS, Prisma, react-pdf) sit behind thin layers. Domain logic in `core` knows none of them.
4. **Open for extension, closed for modification.** New layouts, commands and validation rules are added as new classes, not as new branches in existing code. The design patterns exist largely to make this possible.
5. **Pure where possible.** Domain logic is made of pure functions and immutable data. Side effects (HTTP, database, time, randomness, ids) live at the edges and are injected.
6. **Make illegal states unrepresentable.** Use discriminated unions, literal types and Zod schemas so the type system rejects invalid data.
7. **Don't repeat knowledge.** Every rule, schema or constant is defined in one place (DRY applies to knowledge, not to code that merely looks similar).
8. **YAGNI.** Build what the features need now. Extension points come from the patterns, not from speculative generality.

## Module boundaries

- **Package dependencies:** `web → core`, `api → core`; never `web ↔ api`, never `core → anything`. See [ADR-0001](decisions/0001-monorepo-with-shared-core.md).
- **Feature folders** (web) and **Nest modules** (api) expose a public surface through `index.ts`. Deep imports into another feature's internals are not allowed.
- **No circular imports.**
- Enforced by ESLint (`import-x/no-cycle`, restricted imports per package in `eslint.config.js`).

## TypeScript

- `strict: true`, plus `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
- **No `any`.** Use `unknown` and narrow it. Type assertions (`as`) need a comment explaining why they are safe.
- **No non-null assertions (`!`)** outside tests.
- Exhaustive `switch` on unions ends with an `assertNever(x)` default, so a new variant fails to compile until it is handled.
- Prefer `readonly` properties and `ReadonlyArray` in domain types.
- Types come from Zod schemas (`z.infer`), not from hand-written duplicates.

## Naming

| Kind | Convention | Example |
|---|---|---|
| Files | kebab-case | `command-history.ts`, `two-column-layout.ts` |
| React components | PascalCase file and name | `PreviewPane.tsx` |
| Classes, types, interfaces | PascalCase, no `I` prefix | `LayoutStrategy`, `DocumentMemento` |
| Functions, variables | camelCase, verbs for functions | `resolvePlaceholders`, `detectProfileUpdates` |
| Booleans | `is` / `has` / `can` / `should` | `canUndo`, `isOverridden` |
| Constants | `UPPER_SNAKE_CASE` for true constants | `MAX_COMMAND_HISTORY` |
| Pattern roles | Name the role when it helps | `ReactPdfAdapter`, `PlaceholderHandler`, `MoveSectionCommand` |

Names say *what* something is in domain terms (`documentEntry`, not `item2` or `data`).

## Functions and classes

- **Small and focused.** Functions over about 30 lines, or with more than 3 levels of nesting, get split.
- **At most 3 positional parameters.** More than that becomes an options object.
- **No boolean flag parameters** that switch behaviour (`render(doc, true)`). Use two functions or an options object with named fields.
- **Early returns** instead of deep `if/else` nesting.
- **Command–query separation:** a function either returns information or changes state, not both (pure `execute` returning a new document counts as a query).
- **Composition over inheritance.** Inheritance is used only where a pattern calls for it (e.g. `ValidationHandler`).
- **Dependencies are injected** (NestJS DI in the API, constructor/function parameters in `core`), never imported singletons, so everything is testable.

## React

- Components render; **logic lives in hooks or in `core`**. Components stay under about 150 lines.
- Data fetching goes through TanStack Query hooks in the feature's `api/` folder, never `fetch` inside components.
- Editor changes go through **commands only**; components never change the document directly.
- No prop drilling more than 2 levels deep. Use composition or a feature-level context.
- Accessibility: semantic elements, labelled inputs, keyboard-usable drag-and-drop and dialogs.

## NestJS

- Controller → service → repository; responsibilities as described in [backend.md](architecture/backend.md#layering).
- Services throw **domain errors**; only the global exception filter knows HTTP status codes.
- Every input is validated with the Zod schema from `core`. Every query is scoped by `userId`.

## Errors

- Fail fast at the edges: invalid config stops startup, invalid input is a 400, invalid stored content is a logged error.
- Never swallow errors (`catch {}`). Either handle them meaningfully or let them propagate.
- Error messages for users say what happened and what to do; logs carry the technical detail.

## Code smells we avoid

| Smell | What it looks like | Remedy in this codebase |
|---|---|---|
| **Long method / large class** | A function doing several steps, a 400-line component | Extract functions, hooks and subcomponents; one responsibility each |
| **Switch statements on type** | `if (layout === 'two-column')` scattered around | Polymorphism: [Strategy](design-patterns/strategy.md), handler classes, lookup maps |
| **Duplicated code** | The same validation in the form and the API | Define it once in `core` |
| **Shotgun surgery** | A new layout requires edits in five files | Registries and patterns so that new things are added, not edited in |
| **Feature envy** | A component digging through document internals to compute something | Move the logic to the domain module that owns the data |
| **Primitive obsession** | `string` for ids, dates and layout names everywhere | Branded ids, `YearMonth` type, literal unions like `LayoutId` |
| **Magic numbers / strings** | `setTimeout(fn, 2000)`, `'two-column'` inline | Named constants and typed unions |
| **Long parameter list / flag arguments** | `create(a, b, c, d, true, false)` | Options objects; separate functions |
| **Data clumps** | `startDate, endDate` passed together everywhere | A `DateRange` type |
| **Speculative generality** | Abstract base classes with one implementation "just in case" | Add the abstraction when the second case arrives (patterns aside) |
| **Dead code / commented-out code** | Unused exports, old code in comments | Delete it; Git remembers |
| **Comments explaining *what*** | `// loop over sections` | Clearer names. Comments explain *why*. |
| **Inappropriate intimacy** | Modules reaching into each other's internals | Public `index.ts` surfaces; lint-enforced boundaries |
| **Leaky vendor APIs** | react-pdf or Prisma types used throughout the app | [Adapter](design-patterns/adapter.md), repositories |

## Testing

- **What to test:** all of `core` thoroughly (it holds the patterns and rules), services and repositories in the API, and component behaviour in the web app. A few end-to-end tests cover the main user flows across all of them; edge cases belong in the faster tests below them.
- **Test names describe behaviour:** `it('keeps overridden fields when applying profile updates')`.
- **Arrange–Act–Assert** structure; one behaviour per test.
- **Deterministic:** time and ids are injected; no real network in unit tests.
- **Test data builders** (`aDocument().withSection(…)`) instead of large copied fixtures.
- Tests live next to the code they test: `command-history.ts` / `command-history.test.ts`.
- A bug fix starts with a failing test that reproduces it.

## Tooling enforcement

| Tool | Enforces |
|---|---|
| TypeScript (strict) | Types, exhaustiveness, null safety |
| ESLint | `no-explicit-any`, `no-non-null-assertion`, `import-x/no-cycle`, package boundaries, `complexity` and `max-depth` limits, React hooks rules |
| Prettier | Formatting; no style debates in review |
| CI (GitHub Actions) | `lint`, `typecheck`, `test`, `build` and the end-to-end tests run on every push to `main` |

## Review checklist

Before committing a change:

- [ ] Does each new function/class/component have a single, clear responsibility?
- [ ] Is domain logic in `core` (not in a component or controller)?
- [ ] Were new variants added as new classes or registrations, without editing existing branches?
- [ ] No `any`, no unexplained `as`, no `!`, no magic values?
- [ ] Are inputs validated with the shared schema, and are queries scoped by `userId`?
- [ ] Are there tests for the new behaviour, including edge cases?
- [ ] Is there no dead code, commented-out code or leftover `console.log`?
- [ ] Are docs updated if behaviour, endpoints or patterns changed?
