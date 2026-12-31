import { Link } from 'react-router';
import {
  CreditCard,
  Package,
  ReceiptText,
  UserPlus,
  ClipboardList,
  ContactRound,
} from 'lucide-react';
import { can, canInGym } from '@repzin/auth';
import { Button, Card, ListGroup, ListRow, PageHeader } from '@repzin/ui';
import { useCurrentTenant } from '../guards/tenant-context';
import { useBranchScope } from '../guards/branch-scope';

export function TenantHomePage() {
  const tenant = useCurrentTenant();
  const { branch, branches, search } = useBranchScope();
  const base = `/b/${tenant.tenantCode}`;
  const activeGyms = (branch ? [branch] : branches).filter(
    (gym) => tenant.tenantStatus === 'active' && gym.gymStatus === 'active',
  );
  const canSell = activeGyms.some(
    (gym) =>
      canInGym(tenant, gym.gymId, 'subscriptions.sell') &&
      canInGym(tenant, gym.gymId, 'payments.collect'),
  );
  const canRegister = activeGyms.some((gym) => canInGym(tenant, gym.gymId, 'members.create'));
  const canViewPayments = can(tenant, 'payments.read');
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Home" />
      <div className="grid items-start gap-5 xl:grid-cols-2">
        {(canSell || canViewPayments || can(tenant, 'packages.manage')) && (
          <Card className="flex flex-col gap-5">
            <h2 className="flex items-center gap-3 text-lg font-semibold">
              <span className="grid size-10 place-items-center rounded-control bg-accent-soft text-link">
                <CreditCard aria-hidden className="size-5" />
              </span>
              Payments
            </h2>
            {canSell && (
              <Button asChild block>
                <Link to={`${base}/purchases?new=1${branch ? `&branch=${branch.gymId}` : ''}`}>
                  Add payment
                </Link>
              </Button>
            )}
            {(canViewPayments || can(tenant, 'packages.manage')) && (
              <ListGroup>
                {canViewPayments && (
                  <ListRow
                    leading={<ReceiptText />}
                    title="View payments"
                    link={<Link to={`${base}/payments${search}`} />}
                  />
                )}
                {can(tenant, 'packages.manage') && (
                  <ListRow
                    leading={<Package />}
                    title="Manage packages"
                    link={<Link to={`${base}/packages${search}`} />}
                  />
                )}
              </ListGroup>
            )}
          </Card>
        )}
        {can(tenant, 'members.read') && (
          <Card className="flex flex-col gap-5">
            <h2 className="flex items-center gap-3 text-lg font-semibold">
              <span className="grid size-10 place-items-center rounded-control bg-info-soft text-info">
                <ContactRound aria-hidden className="size-5" />
              </span>
              Members
            </h2>
            {canRegister && (
              <Button variant="tonal" block asChild>
                <Link to={`${base}/members/new${search}`}>
                  <UserPlus aria-hidden /> Register member
                </Link>
              </Button>
            )}
            <ListGroup>
              <ListRow
                leading={<ContactRound />}
                title="Member directory"
                link={<Link to={`${base}/members${search}`} />}
              />
              {canRegister && (
                <ListRow
                  leading={<ClipboardList />}
                  title="Registration requests"
                  link={<Link to={`${base}/members/requests${search}`} />}
                />
              )}
            </ListGroup>
          </Card>
        )}
      </div>
    </div>
  );
}
