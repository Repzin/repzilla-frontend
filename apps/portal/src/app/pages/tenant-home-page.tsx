import { EmptyState, PageHeader } from '@repzin/ui';
import { useCurrentTenant } from '../guards/tenant-context';

export function TenantHomePage() {
  const tenant = useCurrentTenant();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`Welcome,`} dim={tenant.employeeName || tenant.tenantName} />
      <EmptyState title="More coming soon" description="Your business tools will appear here." />
    </div>
  );
}
