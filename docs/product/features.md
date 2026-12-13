# Features

Every feature, with a user story, behaviour and acceptance criteria. Terms follow the [glossary](overview.md#glossary). Implementation details live in the architecture and design-pattern docs linked from each feature.

**Legend:** 🟢 core · 🟡 stretch

---

## F1. Accounts 🟢

**Story:** As a user, I want an account so my profile and CVs are private and available whenever I log in.

- Register with email and password; log in; log out.
- Passwords are hashed; a session is a signed token (see [ADR-0006](../decisions/0006-simple-jwt-auth.md)).
- Each user only ever sees their own data.

**Acceptance criteria**
- Registering with an email that already exists fails with a clear message.
- Passwords shorter than 8 characters are rejected.
- Requests for another user's document return *404* (not *403*, so the document's existence isn't revealed).

## F2. Profile management 🟢

**Story:** As a user, I want to enter my information once and reuse it in every CV.

- **Personal details:** full name, headline, email, phone, location, links (website, GitHub, LinkedIn…).
- **Entries**, in four kinds:
  - *Education:* institution, degree, field, start/end date, GPA (optional), highlights.
  - *Experience:* company, position, location, start/end date or "present", highlights.
  - *Project:* name, role, URL, start/end date, description, highlights, technologies.
  - *Skill group:* name (e.g. "Languages") and a list of skills.
- Add, edit, delete and reorder entries within each kind.
- Every edit to an entry increases its `version` (this drives [F10](#f10-profile-based-updates-)).

**Acceptance criteria**
- Profile changes never modify existing documents directly.
- Deleting a profile entry does not delete its copies in documents.

## F3. Document creation 🟢

**Story:** As a user, I want to create a CV by choosing which profile entries to include.

- "New CV" wizard: title → template → choose entries (all checked by default) → optional application context.
- The selected entries are **copied** into the document, each with a link to its source (see [data-model.md](../architecture/data-model.md#profile-sync)).
- A *Summary* section is document-only (not in the profile) because it is usually tailored per application.

**Acceptance criteria**
- Editing a copied entry in a document doesn't change the profile or other documents.
- A document can be created with an empty selection and filled in later.

## F4. Application context 🟢

**Story:** As a user, I want to record which job a CV is for and reuse generic wording that adapts to it.

- Optional fields on each document: **target company**, **target role**, **notes** (free text, e.g. pasted job post).
- Placeholders `{{company}}` and `{{role}}` may appear in any text field. They are replaced in the preview and the PDF, while the editor keeps the raw token.
- The dashboard shows the context, e.g. "Spotify · Backend Intern".

**Acceptance criteria**
- Changing the target company updates every `{{company}}` in the preview immediately.
- A placeholder with no value, or an unknown key such as `{{salary}}`, produces a validation finding ([F11](#f11-validation-)).

## F5. Templates and customization 🟢

**Story:** As a user, I want to change how my CV looks without re-entering anything.

- Pick a template (layout + default theme). At least two layouts: **single-column** and **two-column** (sidebar for contact and skills).
- Switching layout keeps all content (see [Strategy](../design-patterns/strategy.md)).
- Reorder sections by drag-and-drop; rename and hide/show sections.
- Theme: font family (from a fixed set), accent color, base font size, spacing (compact / normal / relaxed).

**Acceptance criteria**
- Switching layout and switching back produces exactly the original output.
- All customization actions can be undone ([F8](#f8-undo-and-redo-)).

## F6. Live preview 🟢

**Story:** As a user, I want to see what the final PDF looks like while I edit.

- A preview pane next to the editor shows the actual PDF output, including page breaks.
- Updates shortly after typing pauses (debounced).
- Shows the page count.

**Acceptance criteria**
- Preview and exported PDF are identical (they are produced by the same pipeline; see [Adapter](../design-patterns/adapter.md)).

## F7. PDF export 🟢

**Story:** As a user, I want to download my CV as a PDF.

- "Export PDF" uses the validation findings. With errors, it asks first and offers *Review* (opens the findings) or *Export anyway*; warnings alone don't interrupt.
- The file is named after the CV's title, e.g. `Backend CV.pdf`.

**Acceptance criteria**
- Text in the PDF is selectable (real text, not an image).

## F8. Undo and redo 🟢

**Story:** As a user, I want to undo mistakes while editing.

- Covers content edits, adding/removing entries, section moves/renames/visibility, layout and theme changes, restoring a revision and applying profile updates.
- Shortcuts: `Ctrl/Cmd+Z` undo, `Ctrl/Cmd+Shift+Z` redo, plus toolbar buttons.
- Consecutive typing in the same field undoes as one step.
- History is per editing session (see [ADR-0005](../decisions/0005-session-undo-vs-persisted-revisions.md)).

**Acceptance criteria**
- Undo after N operations followed by redo N times returns the exact same document.
- Making a new edit after undoing clears the redo stack.

Pattern: [Command](../design-patterns/command.md).

## F9. Drafts and version history 🟢

**Story:** As a user, I want to keep several CVs and go back to earlier versions of one.

- **Dashboard** lists all documents with title, application context and last-edited time.
- **Autosave:** changes are saved automatically a few seconds after editing stops.
- **Revisions:**
  - *Save version*, with an optional label (e.g. "Sent to Spotify").
  - Automatic revision before risky operations: restoring a revision, applying profile updates.
  - A history panel lists revisions; selecting one previews it; *Restore* replaces the current content (and can be undone).
- At most 20 automatic revisions per document are kept (oldest removed first); manual revisions are kept until deleted.

**Acceptance criteria**
- Restoring a revision restores content, section order, layout and theme together.

Pattern: [Memento](../design-patterns/memento.md).

## F10. Profile-based updates 🟢

**Story:** As a user, after updating my profile I want to push those changes into my existing CVs without losing what I tailored.

- When a document is opened, the app compares each sourced entry with the current profile.
- If anything is newer, a banner offers to *Review updates*.
- The review dialog lists changes field by field:
  - fields the user has **not** edited in this document are pre-selected;
  - fields the user **has** edited (overrides) are shown but not pre-selected;
  - entries whose profile source was deleted are flagged and left untouched.
- Applying is a single undoable command, preceded by an automatic revision.

**Acceptance criteria**
- Applying updates never changes fields that weren't selected.
- After applying, the entry's source version matches the profile, so the banner disappears.

Details: [data-model.md → Profile sync](../architecture/data-model.md#profile-sync).

## F11. Validation 🟢

**Story:** As a user, I want to be warned about mistakes before I send a CV.

Checks:

| Check | Severity | Example |
|---|---|---|
| Missing essential fields | error | No full name or email; an experience entry with no position |
| Unresolved placeholders | error | `{{company}}` but no target company; unknown `{{salary}}` |
| Inconsistent dates | error / warning | End before start (error); start date in the future (warning) |
| Empty visible section | warning | "Projects" shown with no entries |

- Findings appear in a panel. Clicking one jumps to the field.
- Validation runs live in the editor and on export, and is available from the API.

Pattern: [Chain of Responsibility](../design-patterns/chain-of-responsibility.md).

## F12. Document duplication 🟢

**Story:** As a user, I want to copy a CV as a starting point for a different application.

- "Duplicate" on the dashboard or in the editor creates "Copy of <title>".
- The copy keeps content, layout, theme, application context and source links.
- The copy has a new identity, **no revisions** and its own undo history.

**Acceptance criteria**
- Editing the copy never affects the original, including nested data such as highlight lists.

Pattern: [Prototype](../design-patterns/prototype.md).

## F13. JSON Resume import / export 🟢

**Story:** As a user, I want to bring in data I already have and take my data out.

- **Import:** upload a [JSON Resume](https://jsonresume.org/schema) file. It maps `basics` → personal details, `work` → experience, `education`, `projects`, and `skills` → skill groups. A preview shows what will be added before confirming. Imported entries are **appended**; nothing is overwritten.
- **Export:** download the profile as JSON Resume.

**Acceptance criteria**
- An invalid file is rejected with a list of what's wrong; nothing is partially imported.
- Exporting and re-importing into an empty profile yields an equivalent profile, except for one case the format can't express ([details](../architecture/data-model.md#json-resume-mapping)).

---

## Stretch

- 🟡 **More layouts**, e.g. a compact, ATS-friendly plain layout.
- 🟡 **Job-post keyword check:** compare the notes in the application context with the document text and list keywords that are missing.
- 🟡 **Live demo deployment** (see [development.md](../development.md#deployment-optional)).
