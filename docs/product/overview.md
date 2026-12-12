# Product overview

What we are building, for whom and why, plus the shared vocabulary used across all docs.

## Problem

Job seekers rarely send the same CV twice. Each application needs a slightly different emphasis: different projects, a reworded summary, a reordered skills list. With word processors or one-off online builders, that means:

- **Re-typing the same facts** (education, jobs, dates) into several files.
- **Copies drifting apart.** You fix a typo or add a new job in one CV, and the others stay outdated.
- **Losing good versions.** You overwrite last week's version and can't get it back.
- **Errors that slip through**, such as a leftover "[Company Name]", an empty email field, or an end date before the start date.

## Vision

**One profile, many tailored CVs.** The user's professional information lives in a single profile. CVs are built from it, tailored freely, and can be brought back in sync with the profile at any time, without losing the tailoring.

## Target users

- **Students and new graduates** applying to many internships and jobs, often with similar but slightly different CVs.
- **Professionals** who keep several CV variants (for example, a backend role vs. a data role).

## Scope

**In scope (core):** profile management, document creation, templates and customization, live preview, PDF export, drafts, version history, undo/redo, duplication, profile-based updates, validation, application context, JSON Resume import/export, simple email/password accounts.

**Stretch:** additional layouts, keyword matching against a pasted job post, a public live demo deployment.

**Out of scope:** collaborative editing, AI-generated content, OAuth/social login, password reset by email, cover letters, mobile-native apps.

See [features.md](features.md) for the full specification.

## Glossary

| Term | Meaning |
|---|---|
| **Profile** | The user's single source of professional information: personal details plus a list of profile entries. |
| **Profile entry** | One item in the profile: an education record, a job, a project or a skill group. Has a `version` that increases on every edit. |
| **Document** | A CV. The code uses "document"; the UI says "CV". Holds its own copy of the content, plus a layout and a theme. |
| **Section** | A titled block in a document (Experience, Education, Skills…). Sections can be reordered, renamed and hidden. |
| **Document entry** | An entry inside a document section. Usually copied from a profile entry, and it remembers which one (its *source*). |
| **Source / provenance** | The link from a document entry back to the profile entry and version it was copied from. |
| **Override** | A field the user edited directly in a document. Profile updates never silently overwrite an override. |
| **Profile-based update** | Bringing newer profile data into an existing document, field by field, with the user's approval. |
| **Application context** | Optional details about the target application stored on a document: company, role, notes. |
| **Placeholder** | A `{{key}}` token in document text, replaced from the application context when rendered, e.g. `{{company}}`. |
| **Layout** | How sections are arranged on the page (single-column, two-column). Implemented as a Strategy. |
| **Theme** | Visual settings: font, accent color, font size, spacing. |
| **Template** | A ready-made combination of a layout and a default theme that the user picks from. |
| **Revision** | A saved snapshot of a document's content, layout and theme that can be restored later (a Memento). |
| **Command** | One undoable editing operation. Undo and redo walk the command history. |
| **Finding** | One validation result: severity, message, and where in the document it applies. |
| **Render tree** | A layout-neutral description of the page that layouts produce and the PDF adapter consumes. |
