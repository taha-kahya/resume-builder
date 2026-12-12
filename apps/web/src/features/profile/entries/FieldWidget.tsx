import { assertNever } from '@resume-builder/core';

import {
  LinesField,
  PeriodField,
  TagsField,
  TextArea,
  TextField,
  type PeriodValue,
} from '../../../shared/ui/index.ts';
import type { FieldSpec } from './entry-kinds.ts';

export interface FieldWidgetProps {
  spec: FieldSpec<Record<string, unknown>>;
  value: unknown;
  onChange: (value: unknown) => void;
  error: string | undefined;
}

/** The input for one field of an entry form, chosen by the spec's widget. */
export function FieldWidget({ spec, value, onChange, error }: FieldWidgetProps) {
  const common = { label: spec.label, error };
  switch (spec.widget) {
    case 'text':
      return (
        <TextField
          {...common}
          placeholder={spec.placeholder}
          value={value as string}
          onChange={(event) => {
            onChange(event.target.value);
          }}
        />
      );
    case 'textarea':
      return (
        <TextArea
          {...common}
          value={value as string}
          onChange={(event) => {
            onChange(event.target.value);
          }}
        />
      );
    case 'lines':
      return <LinesField {...common} value={value as string[]} onChange={onChange} />;
    case 'tags':
      return (
        <TagsField
          {...common}
          placeholder={spec.placeholder}
          value={value as string[]}
          onChange={onChange}
        />
      );
    case 'period':
      return <PeriodField {...common} value={value as PeriodValue} onChange={onChange} />;
    default:
      return assertNever(spec);
  }
}
