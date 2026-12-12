import { Outlet, createBrowserRouter, type RouteObject } from 'react-router';
import { BusinessesPage } from '../features/businesses/list-page';
import { BusinessDetailPage } from '../features/businesses/detail-page';
import { CreateBusinessPage } from '../features/businesses/create-page';
import { EditApplicationPage } from '../features/businesses/edit-page';
import { OperatorsPage } from '../features/operators/operators-page';
import { AcceptInvitePage } from '../features/operators/accept-invite-page';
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
import { ConsoleHomePage } from './pages/session-redirect';
import { SignInPage } from './pages/sign-in-page';
import { VerifyEmailPage } from './pages/verify-email-page';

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
              { path: '/accept-invite', element: <AcceptInvitePage /> },
              { path: '/not-an-operator', element: <NotOperatorPage /> },
              {
                element: <RequireOperator />,
                children: [
                  {
                    element: <ConsoleShell />,
                    children: [
                      { index: true, element: <ConsoleHomePage /> },
                      { path: 'businesses', element: <BusinessesPage /> },
                      { path: 'businesses/new', element: <CreateBusinessPage /> },
                      { path: 'businesses/:tenantId', element: <BusinessDetailPage /> },
                      { path: 'businesses/:tenantId/edit', element: <EditApplicationPage /> },
                      { path: 'operators', element: <OperatorsPage /> },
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
