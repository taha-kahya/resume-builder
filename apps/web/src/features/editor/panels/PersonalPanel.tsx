import type { PersonalInfo } from '@resume-builder/core';

import { CommandTextField, type CommandTextFieldProps } from '../fields/CommandTextField.tsx';
import { FieldAnchor } from '../validation/FieldAnchor.tsx';
import { LinksEditor } from './LinksEditor.tsx';

type TextFieldSpec = Pick<CommandTextFieldProps, 'label' | 'type' | 'placeholder'> & {
  field: Exclude<keyof PersonalInfo, 'links'>;
};

const FIELDS: readonly TextFieldSpec[] = [
  { field: 'fullName', label: 'Full name' },
  { field: 'headline', label: 'Headline', placeholder: 'Backend Engineer' },
  { field: 'email', label: 'Email', type: 'email' },
  { field: 'phone', label: 'Phone', type: 'tel' },
  { field: 'location', label: 'Location' },
];

/** This CV's copy of the personal details. */
export function PersonalPanel() {
  return (
    <div className="flex flex-col gap-5">
      <h2 className="font-serif text-2xl">Personal details</h2>
      {FIELDS.map(({ field, ...props }) => (
        <CommandTextField key={field} path={{ scope: 'personal', field }} {...props} />
      ))}
      <FieldAnchor path={{ scope: 'personal', field: 'links' }}>
        <LinksEditor />
      </FieldAnchor>
    </div>
  );
}
