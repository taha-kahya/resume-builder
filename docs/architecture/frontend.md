# Frontend

Structure of `apps/web`: routes, folder layout, how editor state works, and the preview/export pipeline.

## Routes

| Path | Page | Auth |
|---|---|---|
| `/login`, `/register` | Auth forms | public |
| `/` | Redirects to `/documents` | — |
| `/documents` | Dashboard: document list, *New CV*, *Duplicate*, *Delete* | required |
| `/documents/new` | New-CV wizard | required |
| `/documents/:id` | Editor: form panel, preview pane, history and validation panels | required |
| `/profile` | Profile editor, JSON Resume import/export | required |

A `RequireAuth` route wrapper redirects to `/login` when there is no token, remembering the page the user wanted; after logging in, `RedirectIfAuthenticated` continues there. The session follows the token store (`useSyncExternalStore`), so when the API rejects an expired token, the HTTP client clears it and the app returns to the login page by itself. Each route has an error boundary.

## Folder structure

Organized **by feature**, not by file type, so related code sits together and features don't reach into each other's internals.

```
apps/web/src/
├── app/                      App shell: router, providers (QueryClient, Auth), layout
├── features/
│   ├── auth/                 login/register pages, session hooks, route guards
│   ├── profile/              profile page, entry forms (entries/), JSON Resume import and export (json-resume/)
│   ├── documents/            dashboard, new-CV wizard, document API hooks
│   ├── editor/
│   │   ├── state/            editorReducer, EditorProvider, useEditor
│   │   ├── panels/           SectionRail, EntryEditor, ApplicationPanel, design/ (template and theme)
│   │   ├── preview/          PreviewPane, usePreviewPdf, usePdfPages, zoom
│   │   ├── export/           ExportButton, useExportPdf
│   │   ├── history/          revision list + restore
│   │   ├── validation/       findings panel
│   │   └── profile-sync/     update banner + review dialog
│   └── rendering/
│       ├── react-pdf/        ReactPdfAdapter, node renderers, font registration
│       ├── pdfjs/            draws PDF pages on canvases for the preview
│       ├── rendering-services.ts   the seam the editor uses (injected via context)
│       └── use-render-pdf.ts       content → PDF (core pipeline, then the renderer)
└── shared/
    ├── api/                  HTTP client (base URL, auth header, error mapping)
    ├── ui/                   generic components: Button, Dialog, TextField…
    └── hooks/                generic hooks: useDebouncedValue, useHotkeys…
```

**Rules**
- A feature exposes a small public surface through its `index.ts`. Other features import only from there.
- `shared/` never imports from `features/`.
- Components render; logic lives in hooks or in `core`. A component that grows past roughly 150 lines, or mixes data fetching with presentation, gets split.

## Forms

Forms use React Hook Form with the **same Zod schemas as the API** (from `core`), so the browser and the server agree on what is valid. API errors with field issues are shown next to the field; others above the submit button.

The **new-CV wizard** (`features/documents/new/`) is one form split into steps. `wizard-steps.ts` lists the steps and the fields each one validates before *Next*; nothing is sent until *Create CV*. All profile entries start selected, and a CV may be created with none.

Profile entry forms are **driven by a spec**, not written per kind. `features/profile/entries/entry-kinds.ts` describes each kind once: its title, its fields (each with a widget: `text`, `textarea`, `lines`, `tags`, `period`), and how to summarize an entry in a list. `EntryForm` and `EntryRow` render any kind from its spec and validate with the kind's schema, so adding a kind means adding a spec, not new components.

## State management

Queries retry once, and only after a network or server error: a 4xx answer won't change by asking again.

Pages show a query through `QueryState` (`shared/ui`): the data, or else a `LoadingState` (spinner and text, `role="status"`), or else an `ErrorState` with *Try again*, which refetches without reloading the page. Data that loaded once stays on screen if a later refetch fails. A missing CV is the one error that can't be retried: the editor says *CV not found* and links back to the dashboard.

There are three kinds of state, each handled by the tool that fits it:

| Kind | Example | Owner |
|---|---|---|
| **Server state** | document list, profile, revisions | TanStack Query |
| **Editor state** | the document being edited + undo/redo history | `useReducer` + `CommandHistory` from `core` |
| **UI state** | which panel is open, dialog visibility | local `useState` |

### Editor state

```ts
// features/editor/state/editor-reducer.ts
interface EditorState {
  history: CommandHistory;          // from core; holds past/future commands
  document: DocumentContent;        // current content
  version: number;                  // the server's version of the last save
}

type EditorAction =
  | { type: 'execute'; command: Command }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'loaded'; document: DocumentContent; version: number }
  | { type: 'saved'; version: number };
```

- The reducer delegates to `CommandHistory`, which is pure and immutable, so the reducer stays a few lines long and all undo logic is tested in `core`.
- UI components never change the document directly. They create a command (e.g. `UpdateFieldCommand.create(document, { path, value })`) and dispatch it. See [Command](../design-patterns/command.md).
- `EditorProvider` holds the state for one document (remounted, keyed by id, to open another). `useEditor()` exposes `execute`, `undo`, `redo`, `canUndo`, `canRedo`, their labels and the current document.
- Undo and redo are buttons in the top bar (their tooltip names the edit, e.g. "Undo Edit position (⌘Z)") and shortcuts: ⌘/Ctrl+Z, ⌘/Ctrl+Shift+Z and Ctrl+Y. The shortcuts work inside text inputs too, replacing the browser's own undo, which doesn't know about commands.
- Sections are reordered by dragging their handle in the rail (dnd-kit), or with the keyboard: focus the handle, Space, arrow keys, Space. Screen readers hear where the section is. A drop runs a `MoveSectionCommand`.
- The loaded document is never refetched while open (`staleTime: Infinity`): the editor owns the content until it is saved.
- The editor page is full-screen with its own top bar, so its route is outside the app shell.
- **Editor fields** bind to the document through `useDraftCommand(value, createCommand)`: `useCommandField(path)` for document fields, `useApplicationField(name)` for the application context. A valid change runs as the command (`UpdateFieldCommand`, `SetApplicationContextCommand`); an invalid one (a half-typed email) stays a local draft with its error next to the input, and is dropped if undo or redo changes the field. The document therefore never holds an invalid value, which the preview relies on.
- Entry fields reuse the profile's entry specs and `FieldWidget`, so a field looks and behaves the same in the profile and in a CV. Removing an entry needs no confirmation, because it can be undone.

### Autosave

`useAutosave` (`features/editor/save/`) watches the editor document. 2 seconds after the last change it sends `PUT /documents/:id` with the `version` it last saved, then records the new version. Edits made during a save are sent by the next one, and an undo back to the saved content sends nothing.

| Status (top bar) | Meaning |
|---|---|
| Saved / Unsaved changes / Saving… | the normal cycle |
| Not saved + *Retry* | A failed save retries after 10 s or on *Retry* while the circuit is closed. |
| Autosave paused | After three consecutive availability failures, the [Circuit Breaker](../design-patterns/circuit-breaker.md) waits 30 s before trying the latest draft once. |
| Not saved + banner | *409 Conflict*: another tab or device saved first. Autosave stops for good and a banner offers *Reload*; nothing is ever overwritten silently |

Closing the editor attempts a final save through the same breaker. While saving is paused, the editor warns before navigation because changes exist only in memory. Closing the tab with pending changes also triggers the browser’s unload warning.

### Validation

`FindingsProvider` (`features/editor/validation/`) runs `validateDocument` from `core` once per document change and shares the findings through context, so the panel, the top bar and the marks never disagree ([Chain of Responsibility](../design-patterns/chain-of-responsibility.md)).

- The top bar shows the count ("1 error, 2 warnings" or "No problems"); clicking it opens the **Checks** panel in the form panel, listing the findings in chain order.
- Picking a finding **jumps to its field**: the editor selects the field's panel (rendered at once with `flushSync`), opens the collapsed entry it is in, and focuses its first input. Every editor field is wrapped in a `FieldAnchor`, which marks it with `data-field` (the path's `fieldKey`) and draws a proofreader's mark in the margin while it has findings.
- Rail items with findings get a small terracotta mark too. The marks are decorative: screen readers get the findings from the panel, and each marked field carries its messages as hidden text.

### History

*History* in the rail opens the saved versions of the CV (`features/editor/history/`), the web's caretaker in the [Memento](../design-patterns/memento.md) pattern.

- **Save version** asks the originator for a memento of the current content (`ResumeDocument.createMemento`) and posts its record to `/documents/:id/revisions`. The name is optional.
- **Preview** fetches the revision (once; revisions never change), turns it back into a `DocumentMemento`, and shows the originator's restored content on the desk instead of the current document, with a notice and *Back to current*. Leaving the history panel ends the preview.
- **Restore** first saves the current content as an automatic revision ("Before restoring …"), then runs a `RestoreRevisionCommand`, so it can be undone like any edit; autosave then saves the restored content. If the automatic revision can't be saved, nothing is restored. `useSaveAutomaticRevision` is shared by every risky operation; applying profile updates uses it too.
- **Delete** asks for confirmation, because it can't be undone.

The panel never reads a memento's content itself: it only passes mementos between the originator and the API.

### Profile updates

`features/editor/profile-sync/` brings profile changes into the CV ([profile sync](data-model.md#profile-sync)).

- `useProfileUpdates` runs `detectProfileUpdates` on the open content and the cached profile. Editing the profile in this tab updates that cache; in the editor, the profile is also refetched when the window gets focus again, so edits made in another tab show up.
- While anything is pending, a banner under the top bar offers *Review updates*. Orphaned entries alone don't show the banner; they are listed in the review.
- The review is a modal dialog (Radix, in `shared/ui/Dialog`) with a before/after table per part. Fields not edited in this CV start selected. For a selected field, the lines it loses are struck out and the lines it gains are underlined, like tracked changes.
- *Apply* saves an automatic revision ("Before applying profile updates") and then runs one `ApplyProfileUpdatesCommand`; if the revision can't be saved, nothing changes. *Skip these updates* runs the command with nothing selected, which only records the profile's versions, so no revision is needed and the same updates aren't offered again.

## Preview and export

```mermaid
flowchart LR
    state[Editor document] --> deb[useDebouncedValue 400 ms]
    deb --> pipe["RenderPipeline.render(content)<br/>core: placeholders → layout strategy"]
    pipe --> tree[RenderTree]
    tree --> adapter["ReactPdfAdapter.toPdf"]
    adapter --> blob[PDF Blob]
    blob --> pages["pdf.js: one canvas per page"] --> preview[PreviewPane]
    blob --> exp[useExportPdf → download]
```

- **The preview is the real PDF.** `usePreviewPdf` renders the exported file itself, and `usePdfPages` draws its pages with pdf.js on canvases on the desk, so what the user sees is exactly what they download: page breaks included. (react-pdf's own viewer embeds the browser's PDF viewer in an iframe, with its toolbar and a reload flash on every change.)
- The editor depends on `RenderingServices` (`loadRenderer`, `openPdf`), provided through `RenderingServicesContext`, never on react-pdf or pdf.js directly. The real services load both libraries on first use, so they are not part of the app's first download; tests pass fakes. See [Adapter](../design-patterns/adapter.md).
- Rendering is debounced (`PREVIEW_DELAY_MS`, 400 ms), and a render that finishes after a newer one started is thrown away, so typing stays responsive. While a render is pending the toolbar says "Updating…"; if one fails, the last good preview stays and the toolbar says so. Before the first page is ready, the empty sheet says "Preparing preview…", or that the preview couldn't be shown.
- Pages are drawn off-screen and then copied, and the previous pages stay until the new PDF is open, so the preview never flashes blank.
- **Export** (`useExportPdf`) renders the document as it is at the click, not the debounced preview, and downloads it named after the CV's title (`toFileName` replaces characters file systems reject). Preview and export share `useRenderPdf`, so they cannot drift apart. The text in the PDF is real text, so applicant tracking systems can read it.
- **Checks before export.** With validation errors, *Export PDF* first asks: *Review* opens the findings panel, *Export anyway* downloads. Warnings alone don't interrupt.
- Fonts are registered once from files bundled with the app, so output does not depend on fonts installed on the user's machine.

## Testing

| What | How |
|---|---|
| Reducer, hooks | Vitest, with a real `CommandHistory` |
| Components | React Testing Library: render, interact, assert on what the user sees |
| User flows, accessibility | Playwright and axe in `e2e/`, against the real API ([development](../development.md#end-to-end-tests)) |
| Adapter | Vitest: given a `RenderTree`, assert on the produced element tree |
| API calls | Mock at the HTTP-client boundary, not inside components |
