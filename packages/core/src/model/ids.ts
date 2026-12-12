import { z } from 'zod';

/*
 * Branded ids: all are strings at runtime, but the compiler keeps them apart,
 * so a SectionId can't be passed where an EntryId is expected.
 * Create one by parsing, e.g. sectionIdSchema.parse(value).
 */

export const documentIdSchema = z.string().min(1).brand<'DocumentId'>();
export type DocumentId = z.infer<typeof documentIdSchema>;

export const sectionIdSchema = z.string().min(1).brand<'SectionId'>();
export type SectionId = z.infer<typeof sectionIdSchema>;

/** Id of an entry inside a document (an education, experience, project or skill group). */
export const entryIdSchema = z.string().min(1).brand<'EntryId'>();
export type EntryId = z.infer<typeof entryIdSchema>;

/** Id of an entry in the user's profile, which document entries can be copied from. */
export const profileEntryIdSchema = z.string().min(1).brand<'ProfileEntryId'>();
export type ProfileEntryId = z.infer<typeof profileEntryIdSchema>;

/** Id of a saved revision of a document. */
export const revisionIdSchema = z.string().min(1).brand<'RevisionId'>();
export type RevisionId = z.infer<typeof revisionIdSchema>;
