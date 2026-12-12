import type { DocumentContent, EntryOfKind, EntrySectionKind } from '../model/document-content.ts';
import type { PersonalInfo } from '../model/personal.ts';
import type { Finding } from './finding.ts';
import {
  describeEntry,
  entryFieldPath,
  printedEntries,
  type PrintedEntry,
} from './printed-entries.ts';
import { ValidationHandler, type ValidationContext } from './validation-handler.ts';

/** A required field and how it is called in a finding. */
type RequiredField<Field extends string> = readonly [field: Field, label: string];

/** Personal details every CV needs. */
const REQUIRED_PERSONAL_FIELDS: readonly RequiredField<keyof PersonalInfo>[] = [
  ['fullName', 'Full name'],
  ['email', 'Email'],
];

/** The fields an entry of each kind needs; the compiler checks the field names. */
const REQUIRED_ENTRY_FIELDS: {
  readonly [K in EntrySectionKind]: readonly RequiredField<keyof EntryOfKind<K>['data'] & string>[];
} = {
  experience: [
    ['position', 'Position'],
    ['company', 'Company'],
  ],
  education: [
    ['institution', 'Institution'],
    ['degree', 'Degree'],
  ],
  projects: [['name', 'Project name']],
  skills: [
    ['name', 'Group name'],
    ['skills', 'Skills'],
  ],
};

/** Reports essential fields left empty, in the personal details and in printed entries. */
export class RequiredFieldsHandler extends ValidationHandler {
  protected check({ content }: ValidationContext): readonly Finding[] {
    return [
      ...missingPersonalFields(content),
      ...printedEntries(content).flatMap(missingEntryFields),
    ];
  }
}

function missingPersonalFields(content: DocumentContent): Finding[] {
  return REQUIRED_PERSONAL_FIELDS.filter(([field]) => isBlank(content.personal.data[field])).map(
    ([field, label]) => ({
      code: 'missing-field',
      severity: 'error',
      message: `${label} is missing.`,
      path: { scope: 'personal', field },
    }),
  );
}

function missingEntryFields(printed: PrintedEntry): Finding[] {
  const data: Readonly<Record<string, unknown>> = printed.entry.data;
  const required: readonly RequiredField<string>[] = REQUIRED_ENTRY_FIELDS[printed.section.kind];
  return required
    .filter(([field]) => isBlank(data[field]))
    .map(([field, label]) => ({
      code: 'missing-field',
      severity: 'error',
      message: `${describeEntry(printed)}: ${label} is missing.`,
      path: entryFieldPath(printed, field),
    }));
}

/** An empty or whitespace-only text, or an empty list. */
function isBlank(value: unknown): boolean {
  return typeof value === 'string'
    ? value.trim() === ''
    : Array.isArray(value) && value.length === 0;
}
