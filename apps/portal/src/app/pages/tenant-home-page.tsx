import { EmptyState, PageHeader } from '@repzin/ui';
import { useCurrentTenant } from '../guards/tenant-context';
import { useBranchScope } from '../guards/branch-scope';

export function TenantHomePage() {
  const tenant = useCurrentTenant();
  const { branch, branches } = useBranchScope();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`Welcome,`} dim={tenant.employeeName || tenant.tenantName} />
      <p className="text-sm text-muted">
        {branches.length === 0
          ? 'No accessible branches'
          : `Viewing: ${branch?.gymName ?? 'All branches'}`}
      </p>
      <EmptyState title="More coming soon" description="Your business tools will appear here." />
    </div>
  );
}
