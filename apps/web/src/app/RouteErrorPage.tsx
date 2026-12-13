import { isRouteErrorResponse, Link, useRouteError } from 'react-router';

import { EmptyState, PageTitle } from '../shared/ui/index.ts';

/** Error boundary of each route: an unexpected error stays on its page, not the whole app. */
export function RouteErrorPage() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;
  const title = notFound ? 'Page not found' : 'Something went wrong';

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <PageTitle title={title} />
      <EmptyState
        level={1}
        title={title}
        description={
          notFound
            ? "This page doesn't exist. It may have been moved or deleted."
            : 'An unexpected error occurred. Reloading the page usually helps.'
        }
        action={
          <Link to="/" className="font-medium text-accent underline-offset-4 hover:underline">
            Back to your CVs
          </Link>
        }
      />
    </main>
  );
}
