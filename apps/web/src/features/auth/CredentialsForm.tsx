import { zodResolver } from '@hookform/resolvers/zod';
import { credentialsSchema, type Credentials } from '@resume-builder/core';
import { useForm, type UseFormSetError } from 'react-hook-form';

import { ApiError } from '../../shared/api/index.ts';
import { Button, TextField } from '../../shared/ui/index.ts';

export interface CredentialsFormProps {
  submitLabel: string;
  /** "current-password" for login, "new-password" for registering, for password managers. */
  passwordAutoComplete: 'current-password' | 'new-password';
  onSubmit: (credentials: Credentials) => Promise<void>;
}

/** Email and password form, validated with the same schema as the API. */
export function CredentialsForm({
  submitLabel,
  passwordAutoComplete,
  onSubmit,
}: CredentialsFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Credentials>({ resolver: zodResolver(credentialsSchema) });

  const submit = handleSubmit(async (credentials) => {
    try {
      await onSubmit(credentials);
    } catch (error) {
      showServerError(error, setError);
    }
  });

  return (
    <form
      onSubmit={(event) => {
        void submit(event);
      }}
      noValidate
      className="flex flex-col gap-5"
    >
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        error={errors.email?.message}
        {...register('email')}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete={passwordAutoComplete}
        error={errors.password?.message}
        {...register('password')}
      />
      {errors.root && (
        <p role="alert" className="text-danger">
          {errors.root.message}
        </p>
      )}
      <Button type="submit" variant="primary" disabled={isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  );
}

/** Puts API errors next to the field they concern, or above the button. */
function showServerError(error: unknown, setError: UseFormSetError<Credentials>): void {
  if (!(error instanceof ApiError)) {
    setError('root', { message: 'Something went wrong. Please try again.' });
    return;
  }
  const fieldIssues = error.issues.filter(
    (issue): issue is typeof issue & { path: keyof Credentials } =>
      issue.path === 'email' || issue.path === 'password',
  );
  fieldIssues.forEach(({ path, message }) => {
    setError(path, { message });
  });
  if (error.code === 'EmailTaken') {
    setError('email', { message: error.message });
  } else if (fieldIssues.length === 0) {
    setError('root', { message: error.message });
  }
}
