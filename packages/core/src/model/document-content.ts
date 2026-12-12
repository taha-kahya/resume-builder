import { z } from 'zod';

import { educationSchema, experienceSchema, projectSchema, skillGroupSchema } from './entries.ts';
import { entryIdSchema, profileEntryIdSchema, sectionIdSchema } from './ids.ts';
import { personalInfoSchema } from './personal.ts';
import { longTextSchema, MAX_LONG_TEXT, shortTextSchema } from './text.ts';
import { versionSchema } from './version.ts';

/*
 * The content of a document: everything a revision must restore.
 * Stored as JSONB in Document.content and Revision.snapshot.
 * See docs/architecture/data-model.md#document-content.
 */

export const MAX_SECTIONS = 20;
export const MAX_ENTRIES_PER_SECTION = 30;
/** Notes may hold a pasted job post, so they get more room than other text. */
export const MAX_APPLICATION_NOTES = 5 * MAX_LONG_TEXT;

/** Which profile entry, and which version of it, a document entry was copied from. */
export const entrySourceSchema = z.object({
  profileEntryId: profileEntryIdSchema,
  version: versionSchema,
});
export type EntrySource = z.infer<typeof entrySourceSchema>;

/** Wraps entry data with its id, provenance and the fields edited in this document. */
function documentEntrySchema<Shape extends z.ZodRawShape>(data: z.ZodObject<Shape>) {
  return z.object({
    id: entryIdSchema,
    data,
    source: entrySourceSchema.nullable(),
    overriddenFields: z.array(data.keyof()),
  });
}

export const documentPersonalSchema = z.object({
  data: personalInfoSchema,
  /** The profile's personalVersion when the details were copied. */
  source: z.object({ version: versionSchema }).nullable(),
  overriddenFields: z.array(personalInfoSchema.keyof()),
});
export type DocumentPersonal = z.infer<typeof documentPersonalSchema>;

export const applicationContextSchema = z.object({
  company: shortTextSchema,
  role: shortTextSchema,
  notes: z.string().max(MAX_APPLICATION_NOTES),
});
export type ApplicationContext = z.infer<typeof applicationContextSchema>;

const sectionBase = {
  id: sectionIdSchema,
  title: shortTextSchema,
  visible: z.boolean(),
};

/** The schema of one entry, per kind of section that holds entries. */
export const DOCUMENT_ENTRY_SCHEMAS = {
  education: documentEntrySchema(educationSchema),
  experience: documentEntrySchema(experienceSchema),
  projects: documentEntrySchema(projectSchema),
  skills: documentEntrySchema(skillGroupSchema),
};

const entriesOf = <Kind extends keyof typeof DOCUMENT_ENTRY_SCHEMAS>(kind: Kind) =>
  z.array(DOCUMENT_ENTRY_SCHEMAS[kind]).max(MAX_ENTRIES_PER_SECTION);

export const sectionSchema = z.discriminatedUnion('kind', [
  z.object({ ...sectionBase, kind: z.literal('summary'), text: longTextSchema }),
  z.object({ ...sectionBase, kind: z.literal('education'), entries: entriesOf('education') }),
  z.object({ ...sectionBase, kind: z.literal('experience'), entries: entriesOf('experience') }),
  z.object({ ...sectionBase, kind: z.literal('projects'), entries: entriesOf('projects') }),
  z.object({ ...sectionBase, kind: z.literal('skills'), entries: entriesOf('skills') }),
]);
export type Section = z.infer<typeof sectionSchema>;
export type SectionKind = Section['kind'];

export type SectionOfKind<K extends SectionKind> = Extract<Section, { kind: K }>;

/** A section that holds entries, i.e. every kind except the summary. */
export type EntrySection = Exclude<Section, { kind: 'summary' }>;
export type EntrySectionKind = EntrySection['kind'];
export type DocumentEntry = EntrySection['entries'][number];
export type EntryOfKind<K extends EntrySectionKind> = SectionOfKind<K>['entries'][number];

export const LAYOUT_IDS = ['single-column', 'two-column'] as const;
export const layoutIdSchema = z.enum(LAYOUT_IDS);
export type LayoutId = z.infer<typeof layoutIdSchema>;

/** Fonts registered with the PDF renderer. */
export const FONT_IDS = ['inter', 'source-serif'] as const;

export const SPACING_IDS = ['compact', 'normal', 'relaxed'] as const;

/** The base font size's range and step, in points. */
export const BASE_FONT_SIZE = { min: 9, max: 12, step: 0.5 } as const;

export const themeSchema = z.object({
  fontFamily: z.enum(FONT_IDS),
  accentColor: z.string().regex(/^#[0-9a-f]{6}$/i, 'must be a hex color like #2b4c7e'),
  /** In points. */
  baseFontSize: z
    .number()
    .min(BASE_FONT_SIZE.min)
    .max(BASE_FONT_SIZE.max)
    .multipleOf(BASE_FONT_SIZE.step),
  spacing: z.enum(SPACING_IDS),
});
export type Theme = z.infer<typeof themeSchema>;

export const CURRENT_SCHEMA_VERSION = 1;

export const documentContentSchema = z
  .object({
    schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
    application: applicationContextSchema,
    personal: documentPersonalSchema,
    /** Array order is display order. */
    sections: z.array(sectionSchema).max(MAX_SECTIONS),
    layout: z.object({ id: layoutIdSchema }),
    theme: themeSchema,
  })
  .superRefine(({ sections }, ctx) => {
    for (const duplicate of findDuplicateIds(sections)) {
      ctx.addIssue({ code: 'custom', path: ['sections'], message: `duplicate id "${duplicate}"` });
    }
  });
export type DocumentContent = z.infer<typeof documentContentSchema>;

/** Section ids and entry ids must be unique within a document. */
function findDuplicateIds(sections: readonly Section[]): string[] {
  const ids = sections.flatMap((section) =>
    section.kind === 'summary'
      ? [section.id]
      : [section.id, ...section.entries.map((entry) => entry.id)],
  );
  return [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
}
