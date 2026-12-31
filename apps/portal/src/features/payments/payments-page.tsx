import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { can, canInGym } from '@repzin/auth';
import { usePayments } from '@repzin/api';
import { formatLkr, todayInColombo } from '@repzin/lib';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  TextField,
  Table,
  THead,
  TBody,
  Tr,
  Th,
  Td,
  useMediaQuery,
} from '@repzin/ui';
import { useCurrentTenant } from '../../app/guards/tenant-context';
import { useBranchScope } from '../../app/guards/branch-scope';

const methods: Record<string, string> = {
  cash: 'Cash',
  bank_transfer: 'Bank transfer',
  card: 'Card',
  other: 'Other',
};
const dates = new Intl.DateTimeFormat('en-LK', {
  timeZone: 'Asia/Colombo',
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function PaymentsPage() {
  const tenant = useCurrentTenant();
  const { branches, branch, selectBranch, invalid } = useBranchScope();
  const eligible = branches.filter((gym) => canInGym(tenant, gym.gymId, 'payments.read'));
  const selected = branch ?? (!tenant.isOwner && eligible.length === 1 ? eligible[0] : null);
  const [from, setFrom] = useState('');
  const [through, setThrough] = useState('');
  function setRange(range: 'today' | 'month' | 'all') {
    const today = todayInColombo();
    setFrom(range === 'all' ? '' : range === 'today' ? today : today.slice(0, 7) + '-01');
    setThrough(range === 'all' ? '' : today);
  }
  const ready = !invalid && (tenant.isOwner || !!selected);
  const canAdd =
    tenant.tenantStatus === 'active' &&
    (selected
      ? selected.gymStatus === 'active' &&
        canInGym(tenant, selected.gymId, 'subscriptions.sell') &&
        canInGym(tenant, selected.gymId, 'payments.collect')
      : can(tenant, 'subscriptions.sell') && can(tenant, 'payments.collect'));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Payments"
        actions={
          canAdd ? (
            <Button asChild>
              <Link
                to={`/b/${tenant.tenantCode}/purchases?new=1&from=payments${selected ? `&branch=${selected.gymId}` : ''}`}
              >
                Add payment
              </Link>
            </Button>
          ) : null
        }
      />
      <div className="grid gap-4 rounded-card border border-line bg-surface p-4 sm:grid-cols-3">
        <Select
          label="Gym"
          value={selected?.gymId ?? ''}
          disabled={!tenant.isOwner}
          onChange={(event) => selectBranch(event.currentTarget.value || null, true)}
        >
          <option value="">{tenant.isOwner ? 'All gyms' : 'Select a gym'}</option>
          {eligible.map((gym) => (
            <option key={gym.gymId} value={gym.gymId}>
              {gym.gymName}
            </option>
          ))}
        </Select>
        <TextField
          label="From date"
          type="date"
          value={from}
          onChange={(event) => setFrom(event.currentTarget.value)}
        />
        <TextField
          label="Through date"
          type="date"
          value={through}
          onChange={(event) => setThrough(event.currentTarget.value)}
        />
        <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
          <Button size="sm" variant="tonal" onClick={() => setRange('today')}>
            Today
          </Button>
          <Button size="sm" variant="tonal" onClick={() => setRange('month')}>
            Month to date
          </Button>
          {(from || through) && (
            <Button size="sm" variant="ghost" onClick={() => setRange('all')}>
              Clear dates
            </Button>
          )}
        </div>
      </div>
      {!ready ? (
        <EmptyState
          title="Select a gym"
          description="Choose your gym to see its payment history."
        />
      ) : from && through && from > through ? (
        <p role="alert" className="text-sm text-danger">
          The start date must be on or before the end date.
        </p>
      ) : (
        <PaymentHistory
          key={`${tenant.tenantId}:${selected?.gymId ?? 'all'}:${from}:${through}`}
          tenantId={tenant.tenantId}
          gymId={selected?.gymId}
          from={from}
          through={through}
        />
      )}
    </div>
  );
}

function PaymentHistory({
  tenantId,
  gymId,
  from,
  through,
}: {
  tenantId: string;
  gymId: string | undefined;
  from: string;
  through: string;
}) {
  const [page, setPage] = useState(1);
  const wide = useMediaQuery('(min-width: 1152px)');
  const query = usePayments(tenantId, { gymId, from, through, page }, true);
  if (query.isPending) return <Skeleton className="h-48" />;
  if (query.isError)
    return (
      <ErrorState
        title="Couldn’t load payments"
        message="Try loading the payment history again."
        onRetry={() => query.refetch()}
      />
    );
  const { metrics, items } = query.data;
  const pages = Math.max(1, Math.ceil(query.data.total / query.data.pageSize));

  return (
    <>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Metric label="Total collected" value={formatLkr(metrics.totalCollected)} />
        <Metric label="Payments" value={String(metrics.paymentCount)} />
        <Metric label="Package payments" value={formatLkr(metrics.membershipCollected)} />
        <Metric label="Registration fees" value={formatLkr(metrics.registrationFeesCollected)} />
      </div>
      {items.length === 0 ? (
        <EmptyState title="No payments found" />
      ) : !wide ? (
        <ul className="divide-y divide-line rounded-card border border-line bg-surface">
          {items.map((payment) => (
            <li key={payment.id}>
              <details className="group">
                <summary className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-semibold">{payment.payer.name}</span>
                    <span className="block text-xs text-muted">
                      {dates.format(new Date(payment.paidAt))}
                    </span>
                  </span>
                  <span className="text-right text-sm">
                    <span className="block font-semibold tabular-nums">
                      {formatLkr(payment.amount)}
                    </span>
                    <span className="text-muted">{methods[payment.method] ?? payment.method}</span>
                  </span>
                  <ChevronDown
                    aria-hidden
                    className="size-4 shrink-0 text-muted group-open:rotate-180"
                  />
                </summary>
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 bg-surface-2 px-4 py-3 text-sm [&_dt]:text-muted [&_dd]:break-words">
                  <dt>Member number</dt>
                  <dd>{payment.payer.memberNumber}</dd>
                  <dt>Purpose</dt>
                  <dd>
                    {payment.purpose === 'membership' ? 'Package purchase' : 'Registration fee'}
                  </dd>
                  {!gymId && (
                    <>
                      <dt>Gym</dt>
                      <dd>{payment.gymName ?? 'Unassigned'}</dd>
                    </>
                  )}
                  <dt>Received by</dt>
                  <dd>{payment.receivedBy}</dd>
                  {payment.externalReference && (
                    <>
                      <dt>Reference</dt>
                      <dd>{payment.externalReference}</dd>
                    </>
                  )}
                </dl>
              </details>
            </li>
          ))}
        </ul>
      ) : (
        <div className="overflow-x-auto rounded-card border border-line">
          <Table>
            <THead>
              <Tr>
                <Th>Date</Th>
                <Th>Paying member</Th>
                <Th>Purpose</Th>
                <Th>Amount</Th>
                <Th>Method</Th>
                {!gymId && <Th>Gym</Th>}
                <Th>Received by</Th>
                <Th>Reference</Th>
              </Tr>
            </THead>
            <TBody>
              {items.map((payment) => (
                <Tr key={payment.id}>
                  <Td>{dates.format(new Date(payment.paidAt))}</Td>
                  <Td>
                    <span className="block font-medium">{payment.payer.name}</span>
                    <span className="text-sm text-muted">{payment.payer.memberNumber}</span>
                  </Td>
                  <Td>
                    {payment.purpose === 'membership' ? 'Package purchase' : 'Registration fee'}
                  </Td>
                  <Td className="font-semibold whitespace-nowrap tabular-nums">
                    {formatLkr(payment.amount)}
                  </Td>
                  <Td>{methods[payment.method] ?? payment.method}</Td>
                  {!gymId && <Td>{payment.gymName ?? 'Unassigned'}</Td>}
                  <Td>{payment.receivedBy}</Td>
                  <Td>
                    <span className="block">{payment.externalReference ?? '—'}</span>
                  </Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        </div>
      )}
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

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card className="min-w-0 p-3">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-base font-bold tracking-tight tabular-nums [overflow-wrap:anywhere] sm:text-xl">
        {value}
      </p>
    </Card>
  );
}
