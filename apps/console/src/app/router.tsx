import { FullScreenSpinner } from '@repzin/ui';
import { Outlet, createBrowserRouter, type RouteObject } from 'react-router';
import { lazyPage } from '../shared/lazy-page';
import { supportRoutes } from '../features/support-mode/support-routes';
import { RequireAuth } from './guards/require-auth';
import { RequireOperator } from './guards/require-operator';
import { RequireVerified } from './guards/require-verified';
import { ConsoleShell } from './layouts/console-shell';
import { CallbackPage } from './pages/callback-page';
import { LoginPage } from './pages/login-page';
import { NotFoundPage } from './pages/not-found-page';
import { NotOperatorPage } from './pages/not-operator-page';
import { RouteErrorPage } from './pages/route-error-page';
import { SignInPage } from './pages/sign-in-page';
import { VerifyEmailPage } from './pages/verify-email-page';

export const consoleRoutes: RouteObject[] = [
  {
    element: <Outlet />,
    errorElement: <RouteErrorPage />,
    HydrateFallback: FullScreenSpinner,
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
              {
                path: '/accept-invite',
                ...lazyPage(() =>
                  import('../features/operators/accept-invite-page').then(
                    (m) => m.AcceptInvitePage,
                  ),
                ),
              },
              { path: '/not-an-operator', element: <NotOperatorPage /> },
              {
                element: <RequireOperator />,
                children: [
                  {
                    element: <ConsoleShell />,
                    children: [
                      {
                        index: true,
                        ...lazyPage(() =>
                          import('./pages/session-redirect').then((m) => m.ConsoleHomePage),
                        ),
                      },
                      {
                        path: 'businesses',
                        ...lazyPage(() =>
                          import('../features/businesses/list-page').then((m) => m.BusinessesPage),
                        ),
                      },
                      {
                        path: 'businesses/new',
                        ...lazyPage(() =>
                          import('../features/businesses/create-page').then(
                            (m) => m.CreateBusinessPage,
                          ),
                        ),
                      },
                      {
                        path: 'businesses/:tenantId',
                        ...lazyPage(() =>
                          import('../features/businesses/detail-page').then(
                            (m) => m.BusinessDetailPage,
                          ),
                        ),
                      },
                      {
                        path: 'businesses/:tenantId/edit',
                        ...lazyPage(() =>
                          import('../features/businesses/edit-page').then(
                            (m) => m.EditApplicationPage,
                          ),
                        ),
                      },
                      {
                        path: 'operators',
                        ...lazyPage(() =>
                          import('../features/operators/operators-page').then(
                            (m) => m.OperatorsPage,
                          ),
                        ),
                      },
                      supportRoutes,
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
