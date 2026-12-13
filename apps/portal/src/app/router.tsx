import { FullScreenSpinner } from '@repzin/ui';
import { Outlet, createBrowserRouter, type RouteObject } from 'react-router';
import { lazyPage } from './lazy-page';
import { devRoutes } from '../dev/dev-routes';
import { OnboardingGuard } from '../features/onboarding/onboarding-guard';
import { CallbackPage } from './pages/callback-page';
import { LoginPage } from './pages/login-page';
import { NotFoundPage } from './pages/not-found-page';
import { RouteErrorPage } from './pages/route-error-page';
import { SessionRedirect } from './pages/session-redirect';
import { SignInPage } from './pages/sign-in-page';
import { VerifyEmailPage } from './pages/verify-email-page';
import { RequireAuth } from './guards/require-auth';
import { RequirePermission } from './guards/require-permission';
import { RequireTenant } from './guards/require-tenant';
import { RequireVerified } from './guards/require-verified';
import { BusinessAdminLayout } from './layouts/business-admin-layout';
import { OwnerShell } from './layouts/owner-shell';

// Phase 6 pages sit under RequirePermission (owner-only in v1).
const adminRoutes = (
  permission: 'tenant.settings.manage' | 'gyms.manage' | 'staff.manage',
  children: RouteObject[],
): RouteObject => ({
  element: <RequirePermission permission={permission} />,
  children,
});

export const portalRoutes: RouteObject[] = [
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
              { path: '/', element: <SessionRedirect /> },
              {
                path: '/welcome',
                ...lazyPage(() =>
                  import('../features/onboarding/welcome-page').then((m) => m.WelcomePage),
                ),
              },
              {
                element: <OnboardingGuard />,
                children: [
                  {
                    path: '/onboarding/status',
                    ...lazyPage(() =>
                      import('../features/onboarding/status-page').then((m) => m.StatusPage),
                    ),
                  },
                  {
                    path: '/onboarding/:step',
                    ...lazyPage(() =>
                      import('../features/onboarding/step-route').then((m) => m.StepRoute),
                    ),
                  },
                ],
              },
              {
                path: '/b',
                ...lazyPage(() =>
                  import('./pages/business-picker-page').then((m) => m.BusinessPickerPage),
                ),
              },
              {
                path: '/b/:tenantCode',
                element: <RequireTenant />,
                children: [
                  {
                    element: <OwnerShell />,
                    children: [
                      {
                        index: true,
                        ...lazyPage(() =>
                          import('./pages/tenant-home-page').then((m) => m.TenantHomePage),
                        ),
                      },
                      {
                        element: <BusinessAdminLayout />,
                        children: [
                          adminRoutes('tenant.settings.manage', [
                            {
                              path: 'settings',
                              ...lazyPage(() =>
                                import('@repzin/business-admin/screens').then(
                                  (m) => m.SettingsPage,
                                ),
                              ),
                            },
                          ]),
                          adminRoutes('gyms.manage', [
                            {
                              path: 'branches',
                              ...lazyPage(() =>
                                import('@repzin/business-admin/screens').then(
                                  (m) => m.BranchesPage,
                                ),
                              ),
                            },
                            {
                              path: 'branches/:gymId',
                              ...lazyPage(() =>
                                import('@repzin/business-admin/screens').then((m) => m.BranchPage),
                              ),
                            },
                          ]),
                          adminRoutes('staff.manage', [
                            {
                              path: 'staff',
                              ...lazyPage(() =>
                                import('@repzin/business-admin/screens').then(
                                  (m) => m.StaffListPage,
                                ),
                              ),
                            },
                            {
                              path: 'staff/:employeeId',
                              ...lazyPage(() =>
                                import('./pages/staff-member-route').then(
                                  (m) => m.StaffMemberRoute,
                                ),
                              ),
                            },
                          ]),
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      ...(import.meta.env.DEV ? devRoutes : []),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const createAppRouter = () => createBrowserRouter(portalRoutes);
