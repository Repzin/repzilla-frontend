import { Link } from 'react-router';
import { can } from '@repzin/auth';
import { Button, Card, PageHeader } from '@repzin/ui';
import { useCurrentTenant } from '../guards/tenant-context';
import { useBranchScope } from '../guards/branch-scope';

export function TenantHomePage() {
  const tenant = useCurrentTenant();
  const { branch, branches, search } = useBranchScope();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`Welcome,`} dim={tenant.employeeName || tenant.tenantName} />
      <p className="text-sm text-muted">
        {branches.length === 0
          ? 'No accessible branches'
          : `Viewing: ${branch?.gymName ?? 'All branches'}`}
      </p>
      {(can(tenant, 'payments.collect') || can(tenant, 'payments.read')) && (
        <Card className="flex flex-col items-start gap-3">
          <h2 className="text-lg font-semibold">Payments</h2>
          <p className="text-sm text-muted">Record a package payment or review collections.</p>
          <div className="flex flex-wrap gap-2">
            {tenant.tenantStatus === 'active' &&
              can(tenant, 'subscriptions.sell') &&
              can(tenant, 'payments.collect') && (
                <Button asChild>
                  <Link
                    to={`/b/${tenant.tenantCode}/purchases?new=1${branch ? `&branch=${branch.gymId}` : ''}`}
                  >
                    Add payment
                  </Link>
                </Button>
              )}
            {can(tenant, 'payments.read') && (
              <Button asChild variant="tonal">
                <Link to={`/b/${tenant.tenantCode}/payments${search}`}>View payments</Link>
              </Button>
            )}
          </div>
        </Card>
      )}
      {can(tenant, 'packages.manage') ? (
        <Button asChild variant="tonal" className="self-start">
          <Link to={`/b/${tenant.tenantCode}/packages${search}`}>Manage packages</Link>
        </Button>
      ) : null}
    </div>
  );
}
