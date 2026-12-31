import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { canInGym } from '@repzin/auth';
import { usePurchases } from '@repzin/api';
import {
  BackLink,
  Button,
  ListGroup,
  ListRow,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
} from '@repzin/ui';
import { useCurrentTenant } from '../../app/guards/tenant-context';
import { useBranchScope } from '../../app/guards/branch-scope';
import { PurchaseForm } from './purchase-form';
import { PurchaseSummary } from './purchase-summary';

export function PurchasesPage() {
  const tenant = useCurrentTenant();
  const { branches, branch, selectBranch } = useBranchScope();
  const [params] = useSearchParams();
  const newPayment = params.get('new') === '1';
  const [adding, setAdding] = useState(newPayment);
  const canSell = (gym: (typeof branches)[number]) =>
    gym.gymStatus === 'active' &&
    tenant.tenantStatus === 'active' &&
    canInGym(tenant, gym.gymId, 'subscriptions.sell') &&
    canInGym(tenant, gym.gymId, 'payments.collect');
  const eligible = branches.filter((gym) =>
    adding ? canSell(gym) : canInGym(tenant, gym.gymId, 'payments.read') || canSell(gym),
  );
  const selected =
    eligible.find((gym) => gym.gymId === branch?.gymId) ??
    (!branch && eligible.length === 1 ? eligible[0] : undefined);
  const canPurchase = selected && canSell(selected);
  const parent = !newPayment ? 'Members' : params.get('from') === 'payments' ? 'Payments' : 'Home';
  const base = `/b/${tenant.tenantCode}`;
  const parentPath = parent === 'Home' ? base : `${base}/${parent.toLowerCase()}`;
  const scope = selected ? `?branch=${selected.gymId}` : '';

  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <BackLink label={parent} link={<Link to={parentPath + scope} />} />
      <PageHeader
        title={adding ? 'Add payment' : 'Package purchases'}
        actions={
          canPurchase ? (
            <Button variant={adding ? 'tonal' : 'primary'} onClick={() => setAdding(!adding)}>
              {adding ? 'View purchases' : 'Purchase package'}
            </Button>
          ) : null
        }
      />
      {selected && (
        <div className="max-w-sm">
          <Select
            label="Gym"
            value={selected.gymId}
            disabled={eligible.length === 1}
            onChange={(event) => selectBranch(event.currentTarget.value, true)}
          >
            {eligible.map((gym) => (
              <option key={gym.gymId} value={gym.gymId}>
                {gym.gymName}
              </option>
            ))}
          </Select>
        </div>
      )}
      {!eligible.length ? (
        <EmptyState title={adding ? 'No gyms available for payments' : 'No gyms available'} />
      ) : !selected ? (
        <section className="flex max-w-2xl flex-col gap-3">
          <h2 className="font-semibold">
            {adding ? 'Which gym is collecting this payment?' : 'Choose a gym'}
          </h2>
          <ListGroup>
            {eligible.map((gym) => (
              <ListRow
                key={gym.gymId}
                leading={<Building2 aria-hidden />}
                title={gym.gymName}
                onPress={() => selectBranch(gym.gymId, true)}
              />
            ))}
          </ListGroup>
        </section>
      ) : adding && canPurchase ? (
        <PurchaseForm
          key={`${tenant.tenantId}:${selected.gymId}`}
          tenantId={tenant.tenantId}
          gymId={selected.gymId}
        />
      ) : canInGym(tenant, selected.gymId, 'payments.read') ? (
        <PurchaseList
          key={`${tenant.tenantId}:${selected.gymId}`}
          tenantId={tenant.tenantId}
          gymId={selected.gymId}
        />
      ) : (
        <EmptyState
          title="Ready to sell a package"
          description="Choose Purchase package to start."
        />
      )}
    </div>
  );
}

function PurchaseList({ tenantId, gymId }: { tenantId: string; gymId: string }) {
  const [page, setPage] = useState(1);
  const purchases = usePurchases(tenantId, gymId, page);
  if (purchases.isPending) return <Skeleton className="h-40" />;
  if (purchases.isError)
    return (
      <ErrorState
        title="Couldn’t load purchases"
        message="Try loading the purchases again."
        onRetry={() => purchases.refetch()}
      />
    );
  const pages = Math.max(1, Math.ceil(purchases.data.total / purchases.data.pageSize));
  return (
    <>
      {!purchases.data.items.length && <EmptyState title="No package purchases yet" />}
      {purchases.data.items.map((item) => (
        <PurchaseSummary key={item.id} purchase={item} />
      ))}
      {(pages > 1 || page > 1) && (
        <Pagination
          page={page}
          pageCount={pages}
          onPageChange={setPage}
          labels={{
            previous: 'Previous',
            next: 'Next',
            summary: (current, total) => `Page ${current} of ${total}`,
          }}
        />
      )}
    </>
  );
}
