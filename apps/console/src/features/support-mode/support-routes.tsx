import { Navigate, type RouteObject } from 'react-router';
import { lazyPage } from '../../shared/lazy-page';
import { RequireSupportMode } from './require-support-mode';

/** `/businesses/:tenantId/support/*`: the shared admin screens, reachable only in support mode. */
export const supportRoutes: RouteObject = {
  path: 'businesses/:tenantId/support',
  element: <RequireSupportMode />,
  children: [
    {
      ...lazyPage(() => import('./support-layout').then((m) => m.SupportLayout)),
      children: [
        { index: true, element: <Navigate to="branches" replace /> },
        {
          path: 'branches',
          ...lazyPage(() => import('@repzin/business-admin/screens').then((m) => m.BranchesPage)),
        },
        {
          path: 'branches/:gymId',
          ...lazyPage(() => import('@repzin/business-admin/screens').then((m) => m.BranchPage)),
        },
        {
          path: 'staff',
          ...lazyPage(() => import('@repzin/business-admin/screens').then((m) => m.StaffListPage)),
        },
        {
          path: 'staff/:employeeId',
          ...lazyPage(() => import('./support-staff-route').then((m) => m.SupportStaffRoute)),
        },
        {
          path: 'settings',
          ...lazyPage(() => import('@repzin/business-admin/screens').then((m) => m.SettingsPage)),
        },
      ],
    },
  ],
};
