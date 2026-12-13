import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { call, qk } from '@repzin/api';
import { BusinessAdminContext, type BusinessAdminContextValue } from '@repzin/business-admin';
import { Button, ErrorState, Skeleton, SupportBar, UnderlineTabs } from '@repzin/ui';
import { useSupportModeStore } from '../../shared/support-mode/support-mode.store';
import { SupportReasonDialog } from '../../shared/support-mode/support-reason-dialog';

const TABS = [
  { key: 'branches', label: 'Branches' },
  { key: 'staff', label: 'Staff' },
  { key: 'settings', label: 'Settings' },
] as const;

/** Frame for the shared business-admin screens while an operator acts inside a business. */
export function SupportLayout() {
  const { tenantId = '' } = useParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const reason = useSupportModeStore((s) => s.reason) ?? '';
  const changeReason = useSupportModeStore((s) => s.changeReason);
  // Same key as the detail page, so the cache is shared; support mode only needs name and status.
  const business = useQuery({
    queryKey: qk.platformTenant(tenantId),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/platform/tenants/{tenantId}', { path: { tenantId }, signal }),
  });

  const [dialog, setDialog] = useState(false);
  // One shared ask: two writes that fail together wait on the same dialog instead of orphaning each other.
  const pendingAsk = useRef<{ promise: Promise<boolean>; resolve: (ok: boolean) => void } | null>(
    null,
  );

  const dropTenantData = useCallback(() => {
    // What an operator saw inside a business must not linger for the next one.
    queryClient.removeQueries({ queryKey: qk.tenant(tenantId) });
  }, [queryClient, tenantId]);

  const exit = useCallback(() => {
    useSupportModeStore.getState().exit();
    dropTenantData();
    void navigate(`/businesses/${tenantId}`);
  }, [dropTenantData, navigate, tenantId]);

  // Leaving the support routes (or moving to another business) ends support mode for the business we
  // left. Deferred so React StrictMode's simulated unmount, which remounts at once, doesn't end it too.
  const activeTenant = useRef<string | null>(null);
  useEffect(() => {
    activeTenant.current = tenantId;
    return () => {
      activeTenant.current = null;
      setTimeout(() => {
        if (activeTenant.current === tenantId) return; // remounted for the same business
        queryClient.removeQueries({ queryKey: qk.tenant(tenantId) });
        const store = useSupportModeStore.getState();
        if (store.tenantId === tenantId) store.exit();
      }, 0);
    };
  }, [queryClient, tenantId]);

  const status = business.data?.status;
  const base = `/businesses/${tenantId}/support`;
  const value = useMemo<BusinessAdminContextValue>(
    () => ({
      tenantId,
      actor: 'support',
      canWrite: status === 'active',
      selfEmployeeId: null,
      path: (sub) => `${base}/${sub}`,
      // The server said the reason was missing or refused: ask again, then the caller retries once.
      requestSupportReason: () => {
        if (!pendingAsk.current) {
          let resolve!: (ok: boolean) => void;
          const promise = new Promise<boolean>((r) => (resolve = r));
          pendingAsk.current = { promise, resolve };
          setDialog(true);
        }
        return pendingAsk.current.promise;
      },
    }),
    [tenantId, status, base],
  );

  const settle = (confirmed: boolean) => {
    setDialog(false);
    pendingAsk.current?.resolve(confirmed);
    pendingAsk.current = null;
  };

  if (business.isError || (status && status !== 'active' && status !== 'suspended')) {
    return (
      <div className="flex flex-col gap-4">
        <ErrorState
          title="Support mode isn't available"
          message="Only active or suspended businesses can be opened in support mode."
        />
        <Button variant="tonal" className="self-start" onClick={exit}>
          Exit support mode
        </Button>
      </div>
    );
  }
  if (!business.data) return <Skeleton className="h-64" />;

  const current = TABS.find((t) => pathname.startsWith(`${base}/${t.key}`))?.key ?? 'branches';

  return (
    <BusinessAdminContext.Provider value={value}>
      <div className="flex flex-col gap-6">
        <SupportBar
          label="Support mode"
          businessName={business.data.name}
          reason={reason}
          changeLabel="Change reason"
          exitLabel="Exit"
          onChange={() => setDialog(true)}
          onExit={exit}
        />
        <p className="-mt-3 text-sm text-muted">Viewing as Repzin support</p>
        <UnderlineTabs
          label="Business sections"
          groupId="support-sections"
          value={current}
          tabs={TABS.map((t) => ({
            key: t.key,
            label: t.label,
            link: <NavLink to={`${base}/${t.key}`} />,
          }))}
        />
        <Outlet />
      </div>
      <SupportReasonDialog
        open={dialog}
        onOpenChange={(open) => !open && settle(false)}
        businessName={business.data.name}
        suspended={status === 'suspended'}
        initialReason={reason}
        title="Change reason"
        confirmLabel="Use this reason"
        onConfirm={(next) => {
          changeReason(next);
          settle(true);
        }}
      />
    </BusinessAdminContext.Provider>
  );
}
