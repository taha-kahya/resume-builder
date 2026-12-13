import type { PersonalInfo } from '@resume-builder/core';

import { CommandTextField, type CommandTextFieldProps } from '../fields/CommandTextField.tsx';
import { FieldAnchor } from '../validation/FieldAnchor.tsx';
import { LinksEditor } from './LinksEditor.tsx';
import { PERSONAL_FIELD_LABELS } from '../../profile/index.ts';

type TextFieldSpec = Pick<CommandTextFieldProps, 'type' | 'placeholder'> & {
  field: Exclude<keyof PersonalInfo, 'links'>;
};

const FIELDS: readonly TextFieldSpec[] = [
  { field: 'fullName' },
  { field: 'headline', placeholder: 'Backend Engineer' },
  { field: 'email', type: 'email' },
  { field: 'phone', type: 'tel' },
  { field: 'location' },
];

/** This CV's copy of the personal details. */
export function PersonalPanel() {
  return (
    <div className="flex flex-col gap-5">
      <h2 className="font-serif text-2xl">Personal details</h2>
      {FIELDS.map(({ field, ...props }) => (
        <CommandTextField
          key={field}
          path={{ scope: 'personal', field }}
          label={PERSONAL_FIELD_LABELS[field]}
          {...props}
        />
      ))}
      <FieldAnchor path={{ scope: 'personal', field: 'links' }}>
        <LinksEditor />
      </FieldAnchor>
    </div>
  );
}
