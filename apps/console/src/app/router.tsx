import { Outlet, createBrowserRouter, type RouteObject } from 'react-router';
import { RequireAuth } from './guards/require-auth';
import { RequireOperator } from './guards/require-operator';
import { RequireVerified } from './guards/require-verified';
import { ConsoleShell } from './layouts/console-shell';
import { CallbackPage } from './pages/callback-page';
import { LoginPage } from './pages/login-page';
import { NotFoundPage } from './pages/not-found-page';
import { NotOperatorPage } from './pages/not-operator-page';
import { PlaceholderPage } from './pages/placeholder-page';
import { RouteErrorPage } from './pages/route-error-page';
import { ConsoleHomePage } from './pages/session-redirect';
import { SignInPage } from './pages/sign-in-page';
import { VerifyEmailPage } from './pages/verify-email-page';

const placeholder = (title: string, phase: number) => (
  <PlaceholderPage title={title} phase={phase} />
);

export const consoleRoutes: RouteObject[] = [
  {
    element: <Outlet />,
    errorElement: <RouteErrorPage />,
    children: [
      { path: '/sign-in', element: <SignInPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/callback', element: <CallbackPage /> },
      {
        element: <RequireAuth />,
        children: [
          { path: '/verify-email', element: <VerifyEmailPage /> },
          {
            element: <RequireVerified />,
            children: [
              { path: '/accept-invite', element: placeholder('Accept invitation', 5) },
              { path: '/not-an-operator', element: <NotOperatorPage /> },
              {
                element: <RequireOperator />,
                children: [
                  {
                    element: <ConsoleShell />,
                    children: [
                      { index: true, element: <ConsoleHomePage /> },
                      { path: 'businesses', element: placeholder('Businesses', 5) },
                      { path: 'businesses/*', element: placeholder('Business', 5) },
                      { path: 'operators', element: placeholder('Operators', 5) },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const createAppRouter = () => createBrowserRouter(consoleRoutes);
