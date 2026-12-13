import { NavLink, Outlet } from 'react-router';

import { AccountMenu } from '../../features/auth/index.ts';
import { cx, MAIN_CONTENT_ID, SkipLink } from '../../shared/ui/index.ts';

const NAV_ITEMS = [
  { to: '/documents', label: 'Documents' },
  { to: '/profile', label: 'Profile' },
] as const;

/** Layout of every signed-in page: top bar with navigation, then the page. */
export function AppShell() {
  return (
    <div className="min-h-screen">
      <SkipLink />
      <header className="border-b border-rule bg-paper">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-8 px-6">
          <span className="font-serif text-xl">Resume Builder</span>
          <nav aria-label="Main" className="flex gap-1">
            {NAV_ITEMS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  cx(
                    'rounded-control px-3 py-1.5 font-medium transition-colors duration-150',
                    isActive ? 'bg-accent-soft text-accent' : 'text-ink-muted hover:text-ink',
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <AccountMenu />
        </div>
      </header>
      {/* Focusable by script, so the skip link moves focus here. */}
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className="mx-auto max-w-6xl px-6 py-10 outline-none"
      >
        <Outlet />
      </main>
    </div>
  );
}
