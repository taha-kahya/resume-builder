import { MAX_LINKS, type PersonalInfo } from '@resume-builder/core';
import { X } from 'lucide-react';
import {
  useFieldArray,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from 'react-hook-form';

import { Button, TextField } from '../../shared/ui/index.ts';

export interface LinksFieldProps {
  control: Control<PersonalInfo>;
  register: UseFormRegister<PersonalInfo>;
  errors: FieldErrors<PersonalInfo>['links'];
}

/** Website, GitHub, LinkedIn…: a list of label and URL pairs. */
export function LinksField({ control, register, errors }: LinksFieldProps) {
  const { fields, append, remove } = useFieldArray({ control, name: 'links' });

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1.5 font-medium">Links</legend>
      {fields.map((field, index) => (
        <div key={field.id} className="grid grid-cols-[10rem_1fr_auto] items-start gap-3">
          <TextField
            label={`Link ${String(index + 1)} label`}
            placeholder="GitHub"
            error={errors?.[index]?.label?.message}
            {...register(`links.${index}.label`)}
          />
          <TextField
            label={`Link ${String(index + 1)} URL`}
            type="url"
            placeholder="https://github.com/you"
            error={errors?.[index]?.url?.message}
            {...register(`links.${index}.url`)}
          />
          <Button
            variant="ghost"
            className="mt-7 px-2"
            aria-label={`Remove link ${String(index + 1)}`}
            onClick={() => {
              remove(index);
            }}
          >
            <X size={16} strokeWidth={1.5} aria-hidden />
          </Button>
        </div>
      ))}
      <Button
        className="self-start"
        disabled={fields.length >= MAX_LINKS}
        onClick={() => {
          append({ label: '', url: '' });
        }}
      >
        Add link
      </Button>
    </fieldset>
  );
}
