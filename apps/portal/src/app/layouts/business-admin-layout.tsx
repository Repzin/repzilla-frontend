import { useCallback, useMemo } from 'react';
import { Outlet } from 'react-router';
import { BusinessAdminContext, type BusinessAdminContextValue } from '@repzin/business-admin';
import { useCurrentTenant } from '../guards/tenant-context';

/** Gives the shared business-admin screens their tenant, the signed-in employee and the portal's URLs. */
export function BusinessAdminLayout() {
  const tenant = useCurrentTenant();
  const path = useCallback<BusinessAdminContextValue['path']>(
    (sub) => `/b/${tenant.tenantCode}/${sub}`,
    [tenant.tenantCode],
  );
  const value = useMemo<BusinessAdminContextValue>(
    () => ({
      tenantId: tenant.tenantId,
      actor: 'owner',
      canWrite: tenant.tenantStatus === 'active',
      selfEmployeeId: tenant.employeeId,
      path,
    }),
    [tenant.tenantId, tenant.tenantStatus, tenant.employeeId, path],
  );
  return (
    <BusinessAdminContext.Provider value={value}>
      <Outlet />
    </BusinessAdminContext.Provider>
  );
}
