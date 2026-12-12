import { zodResolver } from '@hookform/resolvers/zod';
import { personalInfoSchema, type PersonalInfo } from '@resume-builder/core';
import { useForm } from 'react-hook-form';

import { Button, TextField } from '../../shared/ui/index.ts';
import { LinksField } from './LinksField.tsx';
import { useUpdatePersonal } from './use-profile.ts';

export interface PersonalDetailsFormProps {
  personal: PersonalInfo;
}

/** Name and contact details, used at the top of every CV. */
export function PersonalDetailsForm({ personal }: PersonalDetailsFormProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<PersonalInfo>({
    resolver: zodResolver(personalInfoSchema),
    values: personal,
  });
  const update = useUpdatePersonal();

  const save = handleSubmit(async (values) => {
    const saved = await update.mutateAsync(values);
    reset(saved.personal);
  });

  return (
    <form
      onSubmit={(event) => {
        void save(event);
      }}
      noValidate
      className="flex flex-col gap-5"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Full name" error={errors.fullName?.message} {...register('fullName')} />
        <TextField
          label="Headline"
          placeholder="Backend Engineer"
          error={errors.headline?.message}
          {...register('headline')}
        />
        <TextField
          label="Email"
          type="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField label="Phone" type="tel" error={errors.phone?.message} {...register('phone')} />
        <TextField
          label="Location"
          placeholder="Istanbul, Türkiye"
          error={errors.location?.message}
          {...register('location')}
        />
      </div>
      <LinksField control={control} register={register} errors={errors.links} />
      <div className="flex items-center gap-4">
        <Button type="submit" variant="primary" disabled={!isDirty || update.isPending}>
          Save
        </Button>
        <SaveStatus isError={update.isError} isSaved={update.isSuccess && !isDirty} />
      </div>
    </form>
  );
}

function SaveStatus({ isError, isSaved }: { isError: boolean; isSaved: boolean }) {
  if (isError) {
    return (
      <p role="alert" className="text-danger">
        Couldn't save. Please try again.
      </p>
    );
  }
  return isSaved ? (
    <p role="status" className="text-success">
      Saved
    </p>
  ) : null;
}
