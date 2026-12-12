import { useState } from 'react';
import { UserX } from 'lucide-react';
import { Link } from 'react-router';
import { formatPhone } from '@repzin/lib';
import {
  asEmployeeStatus,
  errorMessage,
  isApiError,
  useEmployee,
  useEmployeeAction,
  useGyms,
  useUpdateEmployeeAccess,
  type EmployeeAction,
  type EmployeeListItemDto,
} from '@repzin/api';
import {
  Banner,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
  StatusBadge,
  toast,
} from '@repzin/ui';
import { accessIssue, assignmentsToRoles, toAccessBody, type AccessValues } from '../bodies';
import { useBusinessAdmin } from '../context';
import { isSuspendedError, useAdminWrite } from '../use-admin-write';
import { AccessEditor } from './access-editor';
import { statusInfo } from './employee-info';

export function StaffMemberPage({ employeeId }: { employeeId: string }) {
  const { tenantId, path } = useBusinessAdmin();
  const query = useEmployee(tenantId, employeeId);

  if (query.isError) {
    const missing = isApiError(query.error) && query.error.status === 404;
    return missing ? (
      <EmptyState
        icon={<UserX />}
        title="We couldn't find this person"
        description="They may have been removed, or belong to another business."
        action={
          <Button variant="tonal" asChild>
            <Link to={path('staff')}>Back to staff</Link>
          </Button>
        }
      />
    ) : (
      <ErrorState
        title="Couldn't load this person"
        message="Try again in a moment."
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (!query.data) return <Skeleton className="h-64" />;
  return <Member employee={query.data} />;
}

type Pending = 'disable' | 'revoke-invite' | null;

function Member({ employee }: { employee: EmployeeListItemDto }) {
  const { tenantId, selfEmployeeId, canWrite, path } = useBusinessAdmin();
  const gyms = useGyms(tenantId);
  const write = useAdminWrite();
  const act = useEmployeeAction(tenantId, employee.id);
  const [confirm, setConfirm] = useState<Pending>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const status = asEmployeeStatus(employee.status);
  const info = statusInfo(employee);
  const isSelf = selfEmployeeId === employee.id;
  const editableAccess = canWrite && !isSelf && (status === 'invited' || status === 'active');

  const explain = (error: unknown) => {
    if (!isApiError(error)) return setBanner(errorMessage(error));
    if (error.code === 'employee.last_owner') {
      return setBanner('This is the last owner. Make someone else an owner first.');
    }
    if (error.code === 'employee.invalid_transition') {
      return setBanner('Their status changed. Check and try again.');
    }
    if (error.code === 'resource.version_conflict') {
      return setBanner('Their details changed. Check and try again.');
    }
    if (isSuspendedError(error)) {
      write.refreshAfterSuspend();
      return setBanner('This business is suspended. Changes are turned off.');
    }
    if (error.status === 503) {
      return toast.warning("The email couldn't be sent. Try again later.");
    }
    setBanner(errorMessage(error));
  };

  const run = async (action: EmployeeAction, done: string) => {
    setBanner(null);
    try {
      await write.withSupportRetry(() =>
        act.mutateAsync({ action, expectedVersion: employee.version }),
      );
      write.saved(done);
    } catch (error) {
      explain(error);
    } finally {
      setConfirm(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={employee.name}
        eyebrow={employee.isOwner ? 'Owner' : 'Staff'}
        actions={<StatusBadge tone={info.tone}>{info.label}</StatusBadge>}
      />
      <Button variant="ghost" className="self-start" asChild>
        <Link to={path('staff')}>← All staff</Link>
      </Button>

      <dl className="grid max-w-xl gap-1 text-sm">
        <div className="flex gap-3">
          <dt className="w-20 text-muted">Email</dt>
          <dd>{employee.email ?? '—'}</dd>
        </div>
        <div className="flex gap-3">
          <dt className="w-20 text-muted">Mobile</dt>
          <dd>{employee.phoneNumber ? formatPhone(employee.phoneNumber) : '—'}</dd>
        </div>
        {info.note ? <p className="mt-1 text-muted">{info.note}</p> : null}
      </dl>

      {banner ? <Banner tone="danger">{banner}</Banner> : null}

      {isSelf ? (
        <Banner tone="info">You can&apos;t change your own access.</Banner>
      ) : editableAccess ? (
        // Keyed by version, so a refetch after any change resets the editor to the server state.
        <AccessSection
          key={employee.version}
          employee={employee}
          gyms={gyms.data ?? []}
          onError={explain}
        />
      ) : null}

      {canWrite ? (
        <div className="flex flex-wrap gap-2">
          {status === 'active' && !isSelf ? (
            <Button variant="dangerTonal" onClick={() => setConfirm('disable')}>
              Disable
            </Button>
          ) : null}
          {status === 'disabled' ? (
            <Button
              variant="tonal"
              loading={act.isPending}
              onClick={() => void run('enable', 'Access restored')}
            >
              Enable
            </Button>
          ) : null}
          {status === 'invited' || status === 'expired' || status === 'revoked' ? (
            <Button
              variant="tonal"
              loading={act.isPending}
              onClick={() => void run('resend-invite', 'Invitation sent')}
            >
              Resend invite
            </Button>
          ) : null}
          {status === 'invited' || status === 'expired' ? (
            <Button variant="dangerTonal" onClick={() => setConfirm('revoke-invite')}>
              Revoke invite
            </Button>
          ) : null}
        </div>
      ) : null}

      <ConfirmDialog
        open={confirm === 'disable'}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={`Disable ${employee.name}?`}
        description="They lose access on their next action."
        confirmLabel="Disable"
        tone="danger"
        pending={act.isPending}
        onConfirm={() => void run('disable', 'Access disabled')}
      />
      <ConfirmDialog
        open={confirm === 'revoke-invite'}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={`Revoke the invitation for ${employee.name}?`}
        description="The link in their email stops working."
        confirmLabel="Revoke"
        tone="danger"
        pending={act.isPending}
        onConfirm={() => void run('revoke-invite', 'Invitation revoked')}
      />
    </div>
  );
}

function AccessSection({
  employee,
  gyms,
  onError,
}: {
  employee: EmployeeListItemDto;
  gyms: Parameters<typeof AccessEditor>[0]['gyms'];
  onError: (error: unknown) => void;
}) {
  const { tenantId } = useBusinessAdmin();
  const update = useUpdateEmployeeAccess(tenantId, employee.id);
  const write = useAdminWrite();
  const initial: AccessValues = {
    isOwner: employee.isOwner,
    roles: assignmentsToRoles(employee.assignments),
  };
  const [value, setValue] = useState<AccessValues>(initial);
  const [issue, setIssue] = useState<string | null>(null);
  const changed =
    value.isOwner !== initial.isOwner ||
    JSON.stringify(
      Object.entries(value.roles)
        .filter(([, r]) => r !== 'none')
        .sort(),
    ) !== JSON.stringify(Object.entries(initial.roles).sort());

  const save = async () => {
    const problem = accessIssue(value);
    setIssue(problem);
    if (problem) return;
    try {
      await write.withSupportRetry(() => update.mutateAsync(toAccessBody(value, employee.version)));
      write.saved('Access saved');
    } catch (error) {
      onError(error);
    }
  };

  return (
    <section className="flex max-w-xl flex-col gap-4">
      <h2 className="text-lg font-semibold">Access</h2>
      <AccessEditor
        gyms={gyms}
        value={value}
        onChange={(next) => {
          setValue(next);
          setIssue(null);
        }}
        error={issue}
      />
      <div>
        <Button disabled={!changed} loading={update.isPending} onClick={() => void save()}>
          Save access
        </Button>
      </div>
    </section>
  );
}
