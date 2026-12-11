import { Link, Outlet } from 'react-router';
import { can, type Permission } from '@repzin/auth';
import { Button, EmptyState } from '@repzin/ui';
import { ShieldAlert } from 'lucide-react';
import { useCurrentTenant } from './tenant-context';

export function RequirePermission({ permission }: { permission: Permission }) {
  const tenant = useCurrentTenant();
  if (can(tenant, permission)) return <Outlet />;
  return (
    <EmptyState
      icon={<ShieldAlert />}
      title="You don't have access to this page"
      description="Ask the business owner if you need it."
      action={
        <Button asChild variant="tonal">
          <Link to={`/b/${tenant.tenantCode}`}>Back to home</Link>
        </Button>
      }
    />
  );
}
