import { Outlet, createBrowserRouter, type RouteObject } from 'react-router';
import { BranchesPage, SettingsPage, StaffListPage } from '@repzin/business-admin';
import { devRoutes } from '../dev/dev-routes';
import { OnboardingGuard } from '../features/onboarding/onboarding-guard';
import { StatusPage } from '../features/onboarding/status-page';
import { StepRoute } from '../features/onboarding/step-route';
import { WelcomePage } from '../features/onboarding/welcome-page';
import { BusinessPickerPage } from './pages/business-picker-page';
import { CallbackPage } from './pages/callback-page';
import { LoginPage } from './pages/login-page';
import { NotFoundPage } from './pages/not-found-page';
import { RouteErrorPage } from './pages/route-error-page';
import { SessionRedirect } from './pages/session-redirect';
import { SignInPage } from './pages/sign-in-page';
import { TenantHomePage } from './pages/tenant-home-page';
import { VerifyEmailPage } from './pages/verify-email-page';
import { RequireAuth } from './guards/require-auth';
import { RequirePermission } from './guards/require-permission';
import { RequireTenant } from './guards/require-tenant';
import { RequireVerified } from './guards/require-verified';
import { BusinessAdminLayout } from './layouts/business-admin-layout';
import { OwnerShell } from './layouts/owner-shell';
import { StaffMemberRoute } from './pages/staff-member-route';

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
              { path: '/welcome', element: <WelcomePage /> },
              {
                element: <OnboardingGuard />,
                children: [
                  { path: '/onboarding/status', element: <StatusPage /> },
                  { path: '/onboarding/:step', element: <StepRoute /> },
                ],
              },
              { path: '/b', element: <BusinessPickerPage /> },
              {
                path: '/b/:tenantCode',
                element: <RequireTenant />,
                children: [
                  {
                    element: <OwnerShell />,
                    children: [
                      { index: true, element: <TenantHomePage /> },
                      {
                        element: <BusinessAdminLayout />,
                        children: [
                          adminRoutes('tenant.settings.manage', [
                            { path: 'settings', element: <SettingsPage /> },
                          ]),
                          adminRoutes('gyms.manage', [
                            { path: 'branches', element: <BranchesPage /> },
                          ]),
                          adminRoutes('staff.manage', [
                            { path: 'staff', element: <StaffListPage /> },
                            { path: 'staff/:employeeId', element: <StaffMemberRoute /> },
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
