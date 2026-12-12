# 0003. Documents copy profile entries and track their source

- **Status:** Accepted
- **Date:** 2026-12-12

## Context

Two requirements pull in opposite directions:

1. Each CV is **tailored**. Users rewrite highlights and rename positions per application, and those edits must not leak into the profile or other CVs.
2. When the profile changes (a new job, a fixed typo), users want to **bring the change into existing CVs** without redoing their tailoring ([F10](../product/features.md#f10-profile-based-updates-)).

## Decision

- Documents hold **copies** of profile entries, never live references.
- Each copied entry stores its **provenance**: `source = { profileEntryId, version }`.
- Fields edited inside a document are recorded in `overriddenFields`.
- Profile entries carry a `version` that increases on every edit.
- A pure function in `core/profile-sync` compares a document with the profile and lists changed fields. The user chooses which to apply, and applying is one undoable command.

Details: [data-model.md → Profile sync](../architecture/data-model.md#profile-sync).

## Alternatives considered

- **Live references** (documents point to profile entries). Every profile edit instantly changes every CV, including ones already sent, which breaks tailoring and history.
- **Plain copies without provenance.** Tailoring works, but profile updates have to be re-applied by hand in every CV.
- **Automatic merge without asking.** Risks silently overwriting tailored text; the user should decide.

## Consequences

- Documents and revisions are self-contained and stable over time.
- Updates are explicit and per field, and the UI clearly separates "changed in profile" from "edited here".
- Every edit command on a sourced entry must maintain `overriddenFields`; this is covered by command tests.
- Deleted profile entries leave "orphaned" copies, which are kept and flagged, never removed automatically.
