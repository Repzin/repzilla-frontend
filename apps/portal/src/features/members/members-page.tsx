import { useContext, useState } from 'react';
import { ClipboardList, ContactRound, Plus, ReceiptText, Search } from 'lucide-react';
import { Link } from 'react-router';
import { can } from '@repzin/auth';
import { useMembers } from '@repzin/api';
import { useDebouncedValue } from '@repzin/lib';
import {
  Button,
  Avatar,
  EmptyState,
  ErrorState,
  ListGroup,
  ListRow,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  TextField,
} from '@repzin/ui';
import { useBranchScope } from '../../app/guards/branch-scope';
import { useCurrentTenant } from '../../app/guards/tenant-context';
import { RegistrationBadge } from './member-ui';
import { registrationLabels } from './member-formatting';
import { MemberJoinLink } from './member-join-link';
import { PendingRequestsContext, useRegistrationBranch } from './use-registration-branch';

export function MembersPage() {
  const tenant = useCurrentTenant();
  const { branch, invalid, search: branchSearch } = useBranchScope();
  const { eligible, selected, selectedSearch } = useRegistrationBranch();
  const canRegister = tenant.tenantStatus === 'active' && eligible.length > 0;
  const pendingRequests = useContext(PendingRequestsContext);
  const base = `/b/${tenant.tenantCode}/members`;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader title="Members" />
        {canRegister && (
          <>
            <Button
              asChild
              leadingIcon={<Plus />}
              className="max-lg:px-3 max-lg:text-sm lg:order-last"
            >
              <Link to={`${base}/new${selectedSearch}`}>Register member</Link>
            </Button>
            <div className="grid w-full grid-flow-col auto-cols-fr gap-2 lg:ml-auto lg:flex lg:w-auto">
              {can(tenant, 'subscriptions.sell') && (
                <Button asChild variant="tonal" className="max-lg:px-2 max-lg:text-sm">
                  <Link to={`/b/${tenant.tenantCode}/purchases${selectedSearch}`}>
                    <ReceiptText aria-hidden className="lg:hidden" />
                    <span className="lg:hidden" aria-hidden>
                      Purchases
                    </span>
                    <span className="max-lg:sr-only">Package purchases</span>
                  </Link>
                </Button>
              )}
              <Button asChild variant="tonal" className="max-lg:gap-1.5 max-lg:px-2 max-lg:text-sm">
                <Link to={`${base}/requests${selectedSearch}`}>
                  <ClipboardList aria-hidden className="lg:hidden" />
                  <span className="lg:hidden" aria-hidden>
                    Requests
                  </span>
                  <span className="max-lg:sr-only">Registration requests</span>
                  {pendingRequests > 0 && (
                    <span
                      className="inline-flex min-w-5 items-center justify-center rounded-full bg-warning-soft px-1.5 py-0.5 text-xs font-semibold text-warning"
                      aria-label={`${pendingRequests} pending requests`}
                    >
                      {pendingRequests}
                    </span>
                  )}
                </Link>
              </Button>
            </div>
          </>
        )}
      </div>
      {canRegister &&
        (selected ? (
          <MemberJoinLink key={selected.gymId} tenantId={tenant.tenantId} gymId={selected.gymId} />
        ) : (
          <p className="text-sm text-muted">
            Select a gym above to view and copy its registration link.
          </p>
        ))}
      {invalid || (!tenant.isOwner && !branch) ? (
        <EmptyState
          icon={<ContactRound />}
          title="Select a branch"
          description="Choose a branch to view its members and registrations."
        />
      ) : (
        <MemberList
          key={`${tenant.tenantId}:${branch?.gymId ?? 'all'}`}
          tenantId={tenant.tenantId}
          gymId={branch?.gymId}
          base={base}
          branchSearch={branchSearch}
        />
      )}
    </div>
  );
}

function MemberList({
  tenantId,
  gymId,
  base,
  branchSearch,
}: {
  tenantId: string;
  gymId: string | undefined;
  base: string;
  branchSearch: string;
}) {
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const search = useDebouncedValue(text.trim(), 250);
  const result = useMembers(tenantId, { gymId, search, status: status || undefined, page }, true);
  const maxPage = result.data
    ? Math.max(1, Math.ceil(result.data.total / result.data.pageSize))
    : 1;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <TextField
          label="Search members"
          placeholder="Name, member number or mobile"
          leadingIcon={<Search />}
          maxLength={100}
          value={text}
          onChange={(event) => {
            setText(event.currentTarget.value);
            setPage(1);
          }}
        />
        <Select
          label="Registration status"
          value={status}
          onChange={(event) => {
            setStatus(event.currentTarget.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {Object.entries(registrationLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </div>
      {(text || status) && (
        <div className="flex items-center justify-between gap-2">
          <span role="status" className="text-sm text-muted">
            {result.data && search === text.trim()
              ? `${result.data.total} ${result.data.total === 1 ? 'member' : 'members'}`
              : null}
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setText('');
              setStatus('');
              setPage(1);
            }}
          >
            Clear filters
          </Button>
        </div>
      )}
      {result.isPending ? (
        <Skeleton className="h-40" />
      ) : result.isError ? (
        <ErrorState
          title="Couldn’t load members"
          message="Try loading the list again."
          onRetry={() => result.refetch()}
        />
      ) : result.data.items.length === 0 ? (
        <EmptyState
          icon={<ContactRound />}
          title="No members found"
          description={text || status ? 'Try a different name, number, or status.' : undefined}
        />
      ) : (
        <ListGroup>
          {result.data.items.map((member) => (
            <ListRow
              key={member.id}
              leading={
                <span aria-hidden>
                  <Avatar name={member.name} />
                </span>
              }
              title={member.name}
              subtitle={[member.memberNumber, member.phoneNumber].filter(Boolean).join(' · ')}
              link={<Link to={`${base}/${member.id}${branchSearch}`} />}
              trailing={
                <span className="flex max-w-28 flex-wrap justify-end gap-1 lg:max-w-none">
                  {member.registrations.slice(0, 3).map((registration) => (
                    <RegistrationBadge key={registration.id} status={registration.status} />
                  ))}
                  {member.registrations.length > 3 && (
                    <span className="text-xs text-muted">+{member.registrations.length - 3}</span>
                  )}
                </span>
              }
            />
          ))}
        </ListGroup>
      )}
      {result.data && (maxPage > 1 || page > 1) && (
        <Pagination
          page={page}
          pageCount={maxPage}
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
