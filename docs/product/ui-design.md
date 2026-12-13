# UI design

The look and feel of the app (dashboard, editor, profile): design direction, design tokens, layouts of the main screens, and the signature interactions. CV **templates** (what the exported PDF looks like) are designed separately, with the [layouts](../design-patterns/strategy.md).

## Direction: "Paper & Ink"

The app feels like a calm, well-made print studio. **The CV is a real sheet of paper on a desk**, and everything else is quiet tooling around it.

**Principles**
1. **The page is the hero.** The preview always gets the most space and the strongest visual weight. The interface steps back.
2. **Typography over decoration.** Hierarchy comes from type, spacing and thin rules, not from boxes, gradients or heavy color.
3. **Warm, not sterile.** Off-white paper tones and ink colors, never pure white on pure grey.
4. **Calm motion.** Short, subtle transitions (150–200 ms). Nothing bounces.
5. **Editorial metaphors, used lightly.** Proofreader's marks, track changes, a timeline. Each one supports a real feature; none is just decoration.

## Design tokens

Defined once in the Tailwind theme (`apps/web/src/styles.css`), which turns them into CSS variables and utility classes. Components use names (`bg-desk`, `text-ink`, `rounded-card`, `shadow-sheet`), never raw hex values. Tailwind's default color palette is removed, so a raw color like `bg-gray-100` does not exist.

### Color

| Token | Value | Use |
|---|---|---|
| `desk` | `#F6F3EE` | App background: the "desk" |
| `paper` | `#FFFDF9` | Cards, panels, the CV sheet |
| `ink` | `#1C1B1A` | Primary text |
| `ink-muted` | `#6B6660` | Secondary text, labels |
| `rule` | `#E4DED5` | Borders, dividers |
| `accent` | `#2B4C7E` | Primary actions, links, focus rings (ink blue) |
| `accent-soft` | `#E3E9F2` | Selected states, subtle highlights |
| `mark` | `#C8623E` | Proofreader's marks, attention (terracotta) |
| `mark-ink` | `#A44D2C` | The mark color for small text, such as a warning count |
| `success` | `#4A7455` | Saved, applied, insertions |
| `danger` | `#A8402F` | Errors, destructive actions, deletions |

**Application tags** use six muted "swatch" colors (`#D9C7A7`, `#B9C9B5`, `#C9B8CF`, `#E2B9A6`, `#AFC3D6`, `#D6CDA0`). A company always gets the same swatch, picked from a hash of its name.

**Contrast:** every text color (`ink`, `ink-muted`, `accent`, `mark-ink`, `success`, `danger`) meets WCAG AA (4.5:1) on `desk` and `paper`. `mark` is lighter, so it is used for icons, large text and marks only; small text in that color uses `mark-ink`.

### Typography

| Role | Font | Size / weight |
|---|---|---|
| Display (page titles, empty states) | **Instrument Serif** | 32–40 px, regular |
| Headings (panels, dialogs) | **Instrument Serif** | 20–24 px, regular |
| Interface text | **Geist** | 14 px / 500 for labels, 400 for body |
| Small labels, metadata | **Geist** | 12 px, `ink-muted` |
| Keyboard shortcuts, technical values | **Geist Mono** | 12 px |

Fonts are self-hosted (Fontsource), so there are no requests to third-party font services.

### Shape, space and depth

- **Spacing:** a 4 px base scale (Tailwind default).
- **Radius:** 6 px (`rounded-control`) for inputs and buttons, 10 px (`rounded-card`) for cards and dialogs. The CV sheet has square corners, because it's paper.
- **Borders:** 1 px `rule`. Most separation comes from borders and space, not shadows.
- **Shadows:** only two. `shadow-sheet` gives the CV page a soft, layered paper shadow; `shadow-float` is for popovers, dialogs and the command palette.
- **Icons:** Lucide, 1.5 px stroke, 16–20 px.

## Screens

### Dashboard (`/documents`)

```
┌──────────────────────────────────────────────────────────────┐
│ Resume Builder         Documents   Profile         ⌘K   (TK) │
├──────────────────────────────────────────────────────────────┤
│  Your CVs                                      [ + New CV ]  │
│                                                              │
│  ┌────────┐   ┌────────┐   ┌────────┐   ┌ ─ ─ ─ ─┐           │
│  │▔▔▔▔▔▔▔▔│   │▔▔▔▔▔▔▔▔│   │▔▔▔▔▔▔▔▔│     + New            │
│  │ ═══    │   │ ═══    │   │ ═══    │   │        │           │
│  │ ────── │   │ ────── │   │ ────── │                       │
│  └────────┘   └────────┘   └────────┘   └ ─ ─ ─ ─┘           │
│  Backend CV   Data CV      General                           │
│  ● Spotify ·  ● Google ·   edited 3d ago                     │
│    Backend      Data Eng.                                    │
│  edited 2h    ⚑ 2 issues                                     │
└──────────────────────────────────────────────────────────────┘
```

- A grid of **paper thumbnails**, with title, application tag, last-edited time and a validation badge.
- Hovering (or keyboard focus) lifts the sheet slightly and reveals *Duplicate* and *Delete* on the sheet's corner, so they never take room from the title; the title and the sheet open the CV. On touch screens the actions are always visible.
- Until real renders exist, the thumbnail is a stylized sheet with the title and a text outline in the document's layout.

### Editor (`/documents/:id`)

```
┌──────────────────────────────────────────────────────────────┐
│ ← Backend CV  ● Spotify · Backend    ↶ ↷  Saved   ⚑2  Export │
├──────────┬──────────────────┬────────────────────────────────┤
│ Sections │ Experience       │                                │
│ ≡ Summary│ ┌──────────────┐ │      ┌──────────────────┐      │
│ ≡ Exper. │ │ Company      │ │      │ TAHA KAHYA       │      │
│ ≡ Educ.  │ │ Position     │ │      │ ──────────────── │  ⌐   │
│ ≡ Proj.  │ │ Highlights   │ │      │ Experience       │      │
│ ≡ Skills │ └──────────────┘ │      │ ...              │      │
│          │                  │      └──────────────────┘      │
│ Design   │                  │            page 1 / 1          │
│ History  │                  │      ◦────◦──────◦────●        │
└──────────┴──────────────────┴────────────────────────────────┘
   rail          form panel            desk with the sheet
```

- **Left rail:** *Application*, *Personal details*, *Design* (template, font, size, spacing, accent color) and *History* (saved versions), then the section list you can drag to reorder. Design changes are commands, so they can be undone like edits.
- **Form panel:** fields for the selected section. Calm, labelled inputs; nothing nested more than one level deep.
- **Desk:** the live preview, as a centered sheet on the desk background, with a zoom control and page count.
- **Top bar:** title, application tag, undo/redo, save status ("Saving…" / "Saved"), validation count, *Duplicate* and *Export*.

### Profile (`/profile`)

A single readable column, like a document: personal details at the top, then one titled group per entry kind, with *Export JSON Resume* and *Import JSON Resume* in the page header. Importing opens a dialog: choosing a file shows what it would add (entries per kind, personal details filled in, links added, and the parts that are skipped), or every problem with its path in the file; nothing is sent until *Import*.

## Signature interactions

These five interactions give the app its own character. Each is tied to a feature and has a simpler fallback, so a technical obstacle never blocks the feature itself.

| Interaction | Feature | Full version | Fallback |
|---|---|---|---|
| **Proofreader's marks** | [F11 Validation](features.md#f11-validation-) | Terracotta marks in the margin next to the affected section on the preview sheet; clicking one jumps to the field | Findings panel, plus a mark on each affected section in the rail and on the field itself |
| **History timeline** | [F9 Version history](features.md#f9-drafts-and-version-history-) | A horizontal timeline under the sheet; dragging along it previews each revision on the sheet | A revision list; selecting one previews it |
| **Track changes** | [F10 Profile updates](features.md#f10-profile-based-updates-) | Changes from the profile appear inline: insertions underlined in `success`, removals struck through in `danger` | A before/after table per field, with the same marks on the lines that change |
| **Paper thumbnails** | [F9 Dashboard](features.md#f9-drafts-and-version-history-) | A small render of each CV's real first page | A stylized sheet showing title and section outline |
| **Command palette** (`⌘K`) | [F8](features.md#f8-undo-and-redo-) and all editor actions | Search any action: "Add experience", "Switch to two-column", "Save version" | — (always built; it is a small component) |

**Feasibility notes**
- **Proofreader's marks:** the preview is a PDF, so exact field positions on the page aren't available. Marks are aligned to **sections**, using the section order in the `RenderTree`, not to individual lines.
- **Thumbnails** are rendered once and cached per document version, never on every dashboard load.

## Components

Built on **Radix UI** primitives (accessible dialogs, menus, tooltips, tabs), styled with Tailwind using the tokens above. Command palette: **cmdk**. These live in `apps/web/src/shared/ui`. Components marked *(planned)* are added with the first feature that needs them.

| Component | Notes |
|---|---|
| Button | Primary (`accent` fill), secondary (border), ghost, danger. One primary button per view. |
| TextField, TextArea, DateField | Label above, help or error text below (shared `Field` wrapper). DateField *(planned)*: the `YYYY-MM` date field has a "present" toggle. |
| Card, Sheet | `paper` background; Sheet is the CV page with `shadow-sheet` |
| Tag | Application swatch + text; the swatch comes from a hash of the company name |
| Dialog | Radix: a title, one sentence of description, a scrolling body and the actions at the bottom; `shadow-float` |
| Popover, Tooltip, Tabs, Menu *(planned)* | Radix |
| Toast *(planned)* | Bottom-center, short, for "Saved version", "Copied", errors |
| CommandPalette *(planned)* | cmdk, opened with `⌘K` / `Ctrl+K` |
| EmptyState, LoadingState, ErrorState | Serif headline, one sentence, one action. LoadingState: a small spinner and what is loading. ErrorState: what failed and *Try again*. `QueryState` picks one of them for a query. |
| IconButton, InlineConfirm | Icon-only ghost button with a label; in-place "Delete this…?" confirmation instead of a dialog |

## Accessibility

The target is WCAG 2.2 level AA.

- Every interaction works with the keyboard, including section reordering (dnd-kit keyboard sensor, with spoken announcements of the new position) and the history panel.
- Visible focus ring: 2 px `accent`, offset from the element.
- A "Skip to main content" link is the first stop on every signed-in page. Each page has one `h1`, one `main` landmark, and a tab title naming the page (`PageTitle`).
- Focus is never lost: dialogs keep it inside and return it (Radix); a new wizard step moves it to the step's heading; an in-place confirmation moves it to its safe choice ("Keep").
- Form errors are linked to their field (`aria-invalid`, `aria-describedby`); status messages use `role="status"` and failures `role="alert"`.
- Color is never the only signal: marks and tags also have icons or text, and track changes in the profile updates dialog are read out as "Removed:" and "Added:".
- `prefers-reduced-motion` turns off non-essential motion.
- Checked automatically: the end-to-end tests run [axe](https://github.com/dequelabs/axe-core) on every page, dialog and editor panel, and fail on any WCAG A/AA or best-practice violation.

## Out of scope for now

- Dark mode. Tokens are CSS variables, so it can be added later without touching components.
- Mobile editing. The dashboard and profile are responsive; the editor targets screens 1024 px and wider, and shows a notice on smaller screens.
