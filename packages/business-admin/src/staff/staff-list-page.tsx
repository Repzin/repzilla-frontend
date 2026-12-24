import { useEffect, useState, useRef } from 'react';
import { Plus, Search } from 'lucide-react';
import { Link, NavLink, useSearchParams } from 'react-router';
import { formatPhone, useDebouncedValue } from '@repzin/lib';
import { useEmployees, useGyms, type EmployeeListItemDto } from '@repzin/api';
import {
  Button,
  EmptyState,
  ErrorState,
  ListGroup,
  ListRow,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  StatusBadge,
  Table,
  TBody,
  Td,
  TextField,
  Th,
  THead,
  Tr,
  UnderlineTabs,
  useIsDesktop,
  VisuallyHidden,
} from '@repzin/ui';
import { useBusinessAdmin } from '../context';
import { roleSummary, statusInfo } from './employee-info';
import { InviteDialog } from './invite-dialog';
import { buildStaffParams, parseStaffParams } from './params';

export const STAFF_PAGE_SIZE = 25;

// No counts on the tabs: there is no employee counts endpoint. `revoked` stays a valid URL value
// but is not a tab (revoked people appear under All).
const TABS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'invited', label: 'Invited' },
  { key: 'expired', label: 'Expired' },
  { key: 'disabled', label: 'Disabled' },
] as const;

function Row({ e }: { e: EmployeeListItemDto }) {
  const info = statusInfo(e);
  return (
    <span className="flex flex-col items-start gap-1">
      <StatusBadge tone={info.tone}>{info.label}</StatusBadge>
      {info.note ? <span className="text-xs text-muted">{info.note}</span> : null}
    </span>
  );
}

export function StaffListPage() {
  const { tenantId, path, canWrite } = useBusinessAdmin();
  const desktop = useIsDesktop();
  const [params, setParams] = useSearchParams();
  const { q, status, gymId, page } = parseStaffParams(params);
  const [inviteOpen, setInviteOpen] = useState(false);

  const [text, setText] = useState(q ?? '');
  const debounced = useDebouncedValue(text, 300);
  // The URL is the only source of the filter; typing reaches it after the debounce, and a new
  // search always starts again from page 1.
  const lastDebounced = useRef(debounced);
  const written = useRef(q);
  useEffect(() => {
    // Only a new typed value may write the URL; otherwise Back/Forward would be overwritten by stale text.
    if (lastDebounced.current === debounced) return;
    lastDebounced.current = debounced;
    const next = debounced.trim().slice(0, 100) || undefined;
    if (next === q) return;
    written.current = next;
    setParams(buildStaffParams({ q: next, status, gymId }), { replace: true });
  }, [debounced, q, status, gymId, setParams]);
  // The URL changed from outside (Back, a link): show it in the box.
  useEffect(() => {
    if (q === written.current) return;
    written.current = q;
    setText(q ?? '');
  }, [q]);

  const gyms = useGyms(tenantId);
  const list = useEmployees(tenantId, { q, status, gymId, page, pageSize: STAFF_PAGE_SIZE });
  const pageCount = Math.max(1, Math.ceil((list.data?.total ?? 0) / STAFF_PAGE_SIZE));
  const rows = list.data?.items ?? [];
  const filtered = Boolean(q || status || gymId);
  const branches = gyms.data ?? [];

  // A filter change can leave the page beyond the end.
  useEffect(() => {
    if (list.data && page > pageCount) {
      setParams(buildStaffParams({ q, status, gymId, page: pageCount }), { replace: true });
    }
  }, [list.data, page, pageCount, q, status, gymId, setParams]);

  const clear = () => {
    setText('');
    setParams(new URLSearchParams(), { replace: true });
  };
  const personPath = (id: string) => path(`staff/${id}`);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Staff"
        actions={
          canWrite ? (
            <Button leadingIcon={<Plus />} onClick={() => setInviteOpen(true)}>
              Invite staff
            </Button>
          ) : null
        }
      />

      <UnderlineTabs
        label="Staff status"
        groupId="staff-status"
        value={status ?? 'all'}
        tabs={TABS.map((t) => ({
          key: t.key,
          label: t.label,
          link: (
            <NavLink
              to={`?${buildStaffParams({ status: t.key === 'all' ? undefined : t.key, q, gymId })}`}
            />
          ),
        }))}
      />

      <div className="flex flex-col gap-3 md:flex-row">
        <TextField
          label="Search staff"
          hideLabel
          wrapperClassName="md:flex-1"
          leadingIcon={<Search aria-hidden />}
          placeholder="Search name, email or phone"
          maxLength={100}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        {branches.length > 1 ? (
          <Select
            label="Branch"
            hideLabel
            value={gymId ?? ''}
            onChange={(e) =>
              setParams(
                buildStaffParams({ q, status, gymId: e.currentTarget.value || undefined }),
                {
                  replace: true,
                },
              )
            }
          >
            <option value="">All branches</option>
            {branches.map((g) => (
              <option key={g.id} value={g.id}>
                {g.gymName}
              </option>
            ))}
          </Select>
        ) : null}
      </div>
      {gymId ? (
        <p className="-mt-3 text-sm text-muted">
          Owners work at every branch, so they aren&apos;t listed here.
        </p>
      ) : null}

      {list.isPending ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : list.isError ? (
        <ErrorState
          title="Couldn't load staff"
          message="Check your connection and try again."
          onRetry={() => list.refetch()}
        />
      ) : rows.length === 0 ? (
        filtered ? (
          <EmptyState
            title="No one matches"
            description="Try a different search or filter."
            action={
              <Button variant="tonal" onClick={clear}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            title="No staff yet"
            description="Invite your first team member."
            action={
              canWrite ? (
                <Button onClick={() => setInviteOpen(true)}>Invite staff</Button>
              ) : undefined
            }
          />
        )
      ) : desktop ? (
        <Table>
          <THead>
            <Tr>
              <Th>Name</Th>
              <Th>Email</Th>
              <Th>Phone</Th>
              <Th>Role</Th>
              <Th>Status</Th>
              <Th>
                <VisuallyHidden>Manage</VisuallyHidden>
              </Th>
            </Tr>
          </THead>
          <TBody>
            {rows.map((e) => (
              <Tr key={e.id}>
                <Td link={<Link to={personPath(e.id)} />}>{e.name}</Td>
                <Td>{e.email ?? '—'}</Td>
                <Td>{e.phoneNumber ? formatPhone(e.phoneNumber) : '—'}</Td>
                <Td>{roleSummary(e)}</Td>
                <Td>
                  <Row e={e} />
                </Td>
                <Td className="text-right">
                  <Button size="sm" variant="tonal" asChild>
                    <Link to={personPath(e.id)} aria-label={`Manage ${e.name}`}>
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
          {rows.map((employee) => {
            const info = statusInfo(employee);
            return (
              <ListRow
                key={employee.id}
                link={<Link to={personPath(employee.id)} />}
                title={
                  <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="min-w-0 [overflow-wrap:anywhere]">{employee.name}</span>
                    <StatusBadge tone={info.tone}>{info.label}</StatusBadge>
                  </span>
                }
                subtitle={
                  <span className="mt-1 block [overflow-wrap:anywhere]">
                    {roleSummary(employee)}
                    {info.note && <span className="mt-1 block text-xs">{info.note}</span>}
                  </span>
                }
              />
            );
          })}
        </ListGroup>
      )}

      {pageCount > 1 ? (
        <Pagination
          page={page}
          pageCount={pageCount}
          onPageChange={(next) =>
            setParams(buildStaffParams({ q, status, gymId, page: next }), { replace: true })
          }
          labels={{
            previous: 'Previous',
            next: 'Next',
            summary: (p, c) => `Page ${p} of ${c}`,
          }}
        />
      ) : null}

      <InviteDialog open={inviteOpen} onOpenChange={setInviteOpen} />
    </div>
  );
}
