import { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router';
import { asInstant, formatDate, useDebouncedValue } from '@repzin/lib';
import type { PlatformTenantListItemDto } from '@repzin/api';
import {
  Button,
  EmptyState,
  ErrorState,
  ListGroup,
  ListRow,
  PageHeader,
  Pagination,
  Skeleton,
  StatusBadge,
  Table,
  TBody,
  Td,
  Th,
  THead,
  TextField,
  Tr,
  UnderlineTabs,
  useIsDesktop,
  VisuallyHidden,
} from '@repzin/ui';
import { PAGE_SIZE, usePlatformTenantCounts, usePlatformTenants } from './api';
import { buildParams, parseTenantParams } from '../../shared/list-params';
import { TenantStatusBadge } from './status-badge';
import { OWNER_NOT_READY_LINE, originLabel } from './status';

const TABS = [
  { key: 'provisioning', label: 'Review queue' },
  { key: 'active', label: 'Active' },
  { key: 'suspended', label: 'Suspended' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All' },
] as const;

const EMPTY: Record<string, string> = {
  provisioning: 'No businesses waiting for review',
  active: 'No active businesses yet',
  suspended: 'No suspended businesses',
  rejected: 'No rejected businesses',
  all: 'No businesses yet',
};

function Readiness({ row }: { row: PlatformTenantListItemDto }) {
  if (row.status !== 'provisioning') return null;
  const line = row.ownerStatus === null ? 'No owner yet' : OWNER_NOT_READY_LINE[row.ownerStatus];
  return row.readyToActivate ? (
    <StatusBadge tone="active">Ready</StatusBadge>
  ) : (
    <span className="flex flex-col items-start gap-1">
      <StatusBadge tone="pending">Owner not ready</StatusBadge>
      {line ? <span className="text-xs text-muted">{line}</span> : null}
    </span>
  );
}

export function BusinessesPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const desktop = useIsDesktop();
  const { status, q, page } = parseTenantParams(params);

  const [text, setText] = useState(q ?? '');
  const debounced = useDebouncedValue(text, 300);

  // The URL is the only source of the filter; typing reaches it after the debounce.
  useEffect(() => {
    const next = debounced.trim().slice(0, 100) || undefined;
    if (next === q) return;
    setParams(buildParams({ status, q: next }), { replace: true });
  }, [debounced, q, status, setParams]);

  const counts = usePlatformTenantCounts();
  const list = usePlatformTenants({ status, q, page, pageSize: PAGE_SIZE });
  const pageCount = Math.max(1, Math.ceil((list.data?.total ?? 0) / PAGE_SIZE));

  // A status change can leave the page beyond the end.
  useEffect(() => {
    if (list.data && page > pageCount) {
      setParams(buildParams({ status, q, page: pageCount }), { replace: true });
    }
  }, [list.data, page, pageCount, status, q, setParams]);

  const current = status ?? 'all';
  const countFor = (key: string) =>
    q || !counts.data
      ? undefined
      : key === 'all'
        ? counts.data.total
        : counts.data[key as 'provisioning'];
  const rows = list.data?.items ?? [];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Businesses."
        actions={
          <Button className="max-md:hidden" asChild>
            <Link to="/businesses/new">
              <Plus aria-hidden /> New business
            </Link>
          </Button>
        }
      />
      <UnderlineTabs
        label="Business status"
        groupId="business-status"
        value={current}
        tabs={TABS.map((t) => ({
          key: t.key,
          label: t.label,
          count: countFor(t.key),
          link: (
            <NavLink
              to={`/businesses?${buildParams({ status: t.key === 'all' ? undefined : t.key, q })}`}
            />
          ),
        }))}
      />
      <TextField
        label="Search businesses"
        hideLabel
        leadingIcon={<Search aria-hidden />}
        placeholder="Search name, Business ID or owner email"
        maxLength={100}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />

      {list.isPending ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : list.isError ? (
        <ErrorState
          title="Couldn't load businesses"
          message="Check your connection and try again."
          onRetry={() => void list.refetch()}
        />
      ) : rows.length === 0 ? (
        q ? (
          <EmptyState
            title={`No businesses match "${q}"`}
            action={
              <Button
                variant="tonal"
                onClick={() => {
                  setText('');
                  setParams(buildParams({ status }), { replace: true });
                }}
              >
                Clear search
              </Button>
            }
          />
        ) : (
          <EmptyState title={EMPTY[current] ?? 'No businesses'} />
        )
      ) : desktop ? (
        <Table>
          <THead>
            <Tr>
              <Th>Business</Th>
              <Th>Business ID</Th>
              <Th>Owner</Th>
              <Th>Origin</Th>
              <Th>Submitted</Th>
              <Th>Status</Th>
              <Th>
                <VisuallyHidden>Manage</VisuallyHidden>
              </Th>
            </Tr>
          </THead>
          <TBody>
            {rows.map((row) => (
              <Tr key={row.id}>
                <Td link={<Link to={`/businesses/${row.id}`} />}>{row.name}</Td>
                <Td className="font-mono text-sm">{row.tenantCode}</Td>
                <Td>
                  <span className="block">{row.ownerName ?? '—'}</span>
                  <span className="block text-xs text-muted">{row.ownerEmail ?? ''}</span>
                </Td>
                <Td>{originLabel(row.origin)}</Td>
                <Td>{row.submittedAt ? formatDate(asInstant(row.submittedAt)) : '—'}</Td>
                <Td>
                  <span className="flex flex-col items-start gap-1">
                    <TenantStatusBadge status={row.status} />
                    <Readiness row={row} />
                  </span>
                </Td>
                <Td className="text-right">
                  <Button size="sm" variant="tonal" asChild>
                    <Link to={`/businesses/${row.id}`} aria-label={`Manage ${row.name}`}>
                      Manage
                    </Link>
                  </Button>
                </Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      ) : (
        <ListGroup>
          {rows.map((row) => (
            <ListRow
              key={row.id}
              title={row.name}
              link={<Link to={`/businesses/${row.id}`} />}
              subtitle={`${row.tenantCode} · ${row.ownerName ?? 'No owner'} · ${originLabel(row.origin)}`}
              trailing={
                <span className="flex flex-col items-end gap-1">
                  <TenantStatusBadge status={row.status} />
                  <Readiness row={row} />
                </span>
              }
            />
          ))}
        </ListGroup>
      )}

      {pageCount > 1 ? (
        <Pagination
          page={page}
          pageCount={pageCount}
          onPageChange={(p) => void navigate(`/businesses?${buildParams({ status, q, page: p })}`)}
          labels={{
            previous: 'Previous',
            next: 'Next',
            summary: (p, n) => `Page ${p} of ${n}`,
          }}
        />
      ) : null}
    </div>
  );
}
