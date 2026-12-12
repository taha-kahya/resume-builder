import { useFormContext } from 'react-hook-form';

import { TextArea, TextField } from '../../../shared/ui/index.ts';
import { APPLICATION_COPY } from '../application-copy.ts';
import type { WizardValues } from './wizard-form.ts';

/** The job this CV is for; every field may stay empty. */
export function ApplicationStep() {
  const {
    register,
    formState: { errors },
  } = useFormContext<WizardValues>();
  const { company, role, notes, placeholderHint } = APPLICATION_COPY;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-ink-muted">{placeholderHint}</p>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          {...company}
          error={errors.application?.company?.message}
          {...register('application.company')}
        />
        <TextField
          {...role}
          error={errors.application?.role?.message}
          {...register('application.role')}
        />
      </div>
      <TextArea
        {...notes}
        error={errors.application?.notes?.message}
        {...register('application.notes')}
      />
    </div>
  );
}
