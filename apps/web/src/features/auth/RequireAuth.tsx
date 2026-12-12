import { Navigate, Outlet, useLocation } from 'react-router';

import { useIsLoggedIn } from './session.ts';

/** Where to return after logging in. */
export interface LoginRedirectState {
  from?: string;
}

/** Route guard: renders the child routes only with a session, otherwise goes to /login. */
export function RequireAuth() {
  const loggedIn = useIsLoggedIn();
  const location = useLocation();
  if (!loggedIn) {
    const state: LoginRedirectState = { from: location.pathname + location.search };
    return <Navigate to="/login" replace state={state} />;
  }
  return <Outlet />;
}

/**
 * Route guard for /login and /register: a logged-in user has nothing to do there.
 * Right after logging in, it continues to the page the user originally wanted.
 */
export function RedirectIfAuthenticated() {
  const loggedIn = useIsLoggedIn();
  const location = useLocation();
  if (loggedIn) {
    const from = (location.state as LoginRedirectState | null)?.from ?? '/documents';
    return <Navigate to={from} replace />;
  }
  return <Outlet />;
}
