import { Outlet } from 'react-router';

import { Card } from '../../shared/ui/index.ts';

/** Layout of the logged-out pages: the form as a card on the desk. */
export function AuthLayout() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-6">
      <p className="font-serif text-3xl">Resume Builder</p>
      <Card className="w-full max-w-sm">
        <Outlet />
      </Card>
    </main>
  );
}
