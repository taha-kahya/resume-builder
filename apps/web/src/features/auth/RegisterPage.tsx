import type { Credentials } from '@resume-builder/core';
import { Link } from 'react-router';

import { PageTitle } from '../../shared/ui/index.ts';
import { authApi } from './auth-api.ts';
import { CredentialsForm } from './CredentialsForm.tsx';
import { startSession } from './session.ts';

export function RegisterPage() {
  const register = async (credentials: Credentials) => {
    startSession(await authApi.register(credentials));
  };

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Create an account" />
      <h1 className="font-serif text-3xl">Create an account</h1>
      <CredentialsForm
        submitLabel="Create account"
        passwordAutoComplete="new-password"
        onSubmit={register}
      />
      <p className="text-ink-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-accent hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
