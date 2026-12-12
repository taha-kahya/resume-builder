import { zodResolver } from '@hookform/resolvers/zod';
import { PROFILE_ENTRY_DATA_SCHEMAS, type ProfileEntryKind } from '@resume-builder/core';
import { Controller, useForm, type Resolver } from 'react-hook-form';

import { Button } from '../../../shared/ui/index.ts';
import { specOf } from './entry-kinds.ts';
import { FieldWidget } from './FieldWidget.tsx';

export interface EntryFormProps {
  kind: ProfileEntryKind;
  initial: Record<string, unknown>;
  submitLabel: string;
  onSubmit: (data: Record<string, unknown>) => Promise<unknown>;
  onCancel: () => void;
}

/** Adds or edits an entry of any kind, rendered from the kind's spec and validated by its schema. */
export function EntryForm({ kind, initial, submitLabel, onSubmit, onCancel }: EntryFormProps) {
  const spec = specOf(kind);
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    // The kind's schema checks every field; the form itself handles any kind.
    resolver: zodResolver(PROFILE_ENTRY_DATA_SCHEMAS[kind]) as unknown as Resolver,
    defaultValues: initial,
  });

  const submit = handleSubmit(async (data) => {
    try {
      await onSubmit(data);
    } catch {
      setError('root', { message: "Couldn't save. Please try again." });
    }
  });

  return (
    <form
      onSubmit={(event) => {
        void submit(event);
      }}
      noValidate
      className="flex flex-col gap-5 rounded-card border border-rule bg-desk/50 p-5"
    >
      {spec.fields.map((field) => (
        <Controller
          key={field.name}
          name={field.name}
          control={control}
          render={({ field: { value, onChange } }) => (
            <FieldWidget
              spec={field}
              value={value as unknown}
              onChange={onChange}
              error={firstMessage(errors[field.name])}
            />
          )}
        />
      ))}
      {errors.root && (
        <p role="alert" className="text-danger">
          {errors.root.message}
        </p>
      )}
      <div className="flex gap-3">
        <Button type="submit" variant="primary" disabled={isSubmitting}>
          {submitLabel}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

/** The first message in a field's errors, including those of nested values (list items, dates). */
function firstMessage(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) {
    return undefined;
  }
  if ('message' in error && typeof error.message === 'string' && error.message !== '') {
    return error.message;
  }
  return Object.values(error).map(firstMessage).find(Boolean);
}
