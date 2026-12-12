import { Button } from '../../shared/ui/index.ts';
import { useCurrentUser, useLogout } from './session.ts';

/** The signed-in account in the top bar, with a way out. */
export function AccountMenu() {
  const { data: user } = useCurrentUser();
  const logout = useLogout();

  return (
    <div className="ml-auto flex items-center gap-3">
      {user && <span className="text-ink-muted">{user.email}</span>}
      <Button variant="ghost" onClick={logout}>
        Log out
      </Button>
    </div>
  );
}
