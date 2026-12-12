import { Navigate, type RouteObject } from 'react-router';
import { BranchesPage, SettingsPage, StaffListPage } from '@repzin/business-admin';
import { RequireSupportMode } from './require-support-mode';
import { SupportLayout } from './support-layout';
import { SupportStaffRoute } from './support-staff-route';

/** `/businesses/:tenantId/support/*`: the shared admin screens, reachable only in support mode. */
export const supportRoutes: RouteObject = {
  path: 'businesses/:tenantId/support',
  element: <RequireSupportMode />,
  children: [
    {
      element: <SupportLayout />,
      children: [
        { index: true, element: <Navigate to="branches" replace /> },
        { path: 'branches', element: <BranchesPage /> },
        { path: 'staff', element: <StaffListPage /> },
        { path: 'staff/:employeeId', element: <SupportStaffRoute /> },
        { path: 'settings', element: <SettingsPage /> },
      ],
    },
  ],
};
