import { Navigate, type RouteObject } from 'react-router';

import { DocumentsPage } from '../features/documents/index.ts';
import { ProfilePage } from '../features/profile/index.ts';
import { AppShell } from './layout/AppShell.tsx';
import { RouteErrorPage } from './RouteErrorPage.tsx';

/** The route table (docs/architecture/frontend.md#routes). Unknown paths fall to the error page. */
export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <Navigate to="/documents" replace /> },
      { path: 'documents', element: <DocumentsPage />, errorElement: <RouteErrorPage /> },
      { path: 'profile', element: <ProfilePage />, errorElement: <RouteErrorPage /> },
    ],
  },
];
