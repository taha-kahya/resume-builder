import { useFormContext } from 'react-hook-form';

import { TextField } from '../../../shared/ui/index.ts';
import { LayoutPicker } from './LayoutPicker.tsx';
import type { WizardValues } from './wizard-form.ts';

export function BasicsStep() {
  const {
    register,
    formState: { errors },
  } = useFormContext<WizardValues>();

  return (
    <div className="flex flex-col gap-6">
      <TextField
        label="Title"
        description="Only you see it, e.g. the job you're applying for."
        placeholder="Backend CV"
        autoFocus
        error={errors.title?.message}
        {...register('title')}
      />
      <LayoutPicker />
    </div>
  );
}
