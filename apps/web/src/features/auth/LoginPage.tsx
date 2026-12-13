import type { Credentials } from '@resume-builder/core';
import { Link } from 'react-router';

import { PageTitle } from '../../shared/ui/index.ts';
import { authApi } from './auth-api.ts';
import { CredentialsForm } from './CredentialsForm.tsx';
import { startSession } from './session.ts';

export function LoginPage() {
  const login = async (credentials: Credentials) => {
    startSession(await authApi.login(credentials));
  };

  return (
    <div className="flex flex-col gap-6">
      <PageTitle title="Log in" />
      <h1 className="font-serif text-3xl">Log in</h1>
      <CredentialsForm
        submitLabel="Log in"
        passwordAutoComplete="current-password"
        onSubmit={login}
      />
      <p className="text-ink-muted">
        New here?{' '}
        <Link to="/register" className="font-medium text-accent hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
