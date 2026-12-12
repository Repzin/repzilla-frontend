import { useEffect } from 'react';
import { Navigate, Outlet, useParams } from 'react-router';
import { usePortalSession } from '@repzin/auth';
import { Banner, toast } from '@repzin/ui';
import { useContextHintStore } from '../stores/context-hint.store';
import { TenantContext } from './tenant-context';

export function RequireTenant() {
  const { tenantCode } = useParams();
  const session = usePortalSession();
  const setTenant = useContextHintStore((s) => s.setTenant);
  const tenant =
    session.kind === 'member'
      ? session.me.tenants.find((t) => t.tenantCode === tenantCode && t.employeeStatus === 'active')
      : undefined;
  const known = Boolean(tenant);

  useEffect(() => {
    if (tenant) setTenant(tenant.tenantCode);
  }, [tenant, setTenant]);

  useEffect(() => {
    if (session.kind === 'member' && !known) {
      toast.error('You no longer have access to that business');
    }
  }, [session.kind, known]);

  if (!tenant) return session.kind === 'member' ? <Navigate to="/b" replace /> : null;

  return (
    <TenantContext.Provider value={tenant}>
      {tenant.tenantStatus === 'suspended' ? (
        <div className="p-4">
          <Banner tone="warning" title="This business is suspended">
            It is read-only until Repzin reactivates it.
          </Banner>
        </div>
      ) : null}
      <Outlet />
    </TenantContext.Provider>
  );
}
