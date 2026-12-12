import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

import { createQueryClient } from '../app/query-client.ts';
import { routes } from '../app/routes.tsx';
import { RenderingServicesContext } from '../features/rendering/rendering-services.ts';
import { fakeRenderingServices } from './rendering.ts';

/** Renders the real app at a path, with a fresh query cache and fake PDF rendering. */
export function renderRoute(path: string, rendering = fakeRenderingServices().services) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RenderingServicesContext value={rendering}>
        <RouterProvider router={router} />
      </RenderingServicesContext>
    </QueryClientProvider>,
  );
  return router;
}
