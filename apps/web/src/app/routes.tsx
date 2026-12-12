import { Navigate, type RouteObject } from 'react-router';

import {
  AuthLayout,
  LoginPage,
  RedirectIfAuthenticated,
  RegisterPage,
  RequireAuth,
} from '../features/auth/index.ts';
import { DocumentsPage, NewDocumentPage } from '../features/documents/index.ts';
import { EditorPage } from '../features/editor/index.ts';
import { ProfilePage } from '../features/profile/index.ts';
import { AppShell } from './layout/AppShell.tsx';
import { RouteErrorPage } from './RouteErrorPage.tsx';

/** The route table (docs/architecture/frontend.md#routes). Unknown paths fall to the error page. */
export const routes: RouteObject[] = [
  {
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <RedirectIfAuthenticated />,
        children: [
          {
            element: <AuthLayout />,
            children: [
              { path: 'login', element: <LoginPage /> },
              { path: 'register', element: <RegisterPage /> },
            ],
          },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          // The editor is full-screen, with its own top bar.
          { path: 'documents/:id', element: <EditorPage />, errorElement: <RouteErrorPage /> },
          {
            element: <AppShell />,
            children: [
              { index: true, element: <Navigate to="/documents" replace /> },
              { path: 'documents', element: <DocumentsPage />, errorElement: <RouteErrorPage /> },
              {
                path: 'documents/new',
                element: <NewDocumentPage />,
                errorElement: <RouteErrorPage />,
              },
              { path: 'profile', element: <ProfilePage />, errorElement: <RouteErrorPage /> },
            ],
          },
        ],
      },
    ],
  },
];
