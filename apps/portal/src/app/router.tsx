import { Outlet, createBrowserRouter, type RouteObject } from 'react-router';
import { devRoutes } from '../dev/dev-routes';
import { OnboardingGuard } from '../features/onboarding/onboarding-guard';
import { StatusPage } from '../features/onboarding/status-page';
import { StepRoute } from '../features/onboarding/step-route';
import { WelcomePage } from '../features/onboarding/welcome-page';
import { BusinessPickerPage } from './pages/business-picker-page';
import { CallbackPage } from './pages/callback-page';
import { LoginPage } from './pages/login-page';
import { NotFoundPage } from './pages/not-found-page';
import { PlaceholderPage } from './pages/placeholder-page';
import { RouteErrorPage } from './pages/route-error-page';
import { SessionRedirect } from './pages/session-redirect';
import { SignInPage } from './pages/sign-in-page';
import { TenantHomePage } from './pages/tenant-home-page';
import { VerifyEmailPage } from './pages/verify-email-page';
import { RequireAuth } from './guards/require-auth';
import { RequirePermission } from './guards/require-permission';
import { RequireTenant } from './guards/require-tenant';
import { RequireVerified } from './guards/require-verified';
import { OwnerShell } from './layouts/owner-shell';

const placeholder = (title: string, phase: number) => (
  <PlaceholderPage title={title} phase={phase} />
);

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
                      adminRoutes('tenant.settings.manage', [
                        { path: 'settings', element: placeholder('Settings', 6) },
                      ]),
                      adminRoutes('gyms.manage', [
                        { path: 'branches', element: placeholder('Branches', 6) },
                        { path: 'branches/:gymCode', element: placeholder('Branch', 6) },
                      ]),
                      adminRoutes('staff.manage', [
                        { path: 'staff', element: placeholder('Staff', 6) },
                        { path: 'staff/:employeeId', element: placeholder('Employee', 6) },
                      ]),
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
