import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { canInGym } from '@repzin/auth';
import {
  useChangeMemberRegistrationStatus,
  useMember,
  useMemberRegistrationHistory,
  useRegisterExistingMember,
  type MemberDto,
  type RegistrationDto,
} from '@repzin/api';
import {
  Button,
  Card,
  DescriptionDetail,
  DescriptionList,
  DescriptionTerm,
  EmptyState,
  ErrorState,
  PageHeader,
  Select,
  Skeleton,
  TextField,
} from '@repzin/ui';
import { useBranchScope } from '../../app/guards/branch-scope';
import { useCurrentTenant } from '../../app/guards/tenant-context';
import { MemberForm } from './member-form';
import { MemberError, RegistrationBadge } from './member-ui';
import { registrationLabels, showMemberDate } from './member-formatting';

export function MemberPage() {
  const { memberId = '' } = useParams();
  const tenant = useCurrentTenant();
  const { branch, invalid } = useBranchScope();
  const canRead = !invalid && (tenant.isOwner || !!branch);
  const member = useMember(tenant.tenantId, memberId, branch?.gymId, canRead && !!memberId);

  if (!canRead)
    return (
      <EmptyState
        title="Select a branch"
        description="Choose a branch to open this member profile."
      />
    );
  if (member.isPending) return <Skeleton className="h-48" />;
  if (member.isError)
    return (
      <ErrorState
        title="Couldn’t open member profile"
        message="Check your branch selection and try again."
        onRetry={() => member.refetch()}
      />
    );

  return (
    <Profile
      key={`${tenant.tenantId}:${member.data.id}:${branch?.gymId ?? 'all'}`}
      member={member.data}
    />
  );
}

function Profile({ member }: { member: MemberDto }) {
  const tenant = useCurrentTenant();
  const { branches, branch } = useBranchScope();
  const [edit, setEdit] = useState(false);
  const [target, setTarget] = useState(branch?.gymId ?? '');
  const navigate = useNavigate();
  const active = branches.filter(
    (item) => item.gymStatus === 'active' && canInGym(tenant, item.gymId, 'members.create'),
  );
  const gym =
    active.find((item) => item.gymId === target) ??
    active.find((item) => item.gymId === branch?.gymId);
  const canRegister = tenant.tenantStatus === 'active' && active.length > 0;
  const canWrite = tenant.isOwner && canRegister;
  const isLinked = member.registrations.some((item) => item.gymId === gym?.gymId);
  const shown = (value: string | null | undefined) => value || '—';

  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <PageHeader
        title={member.name}
        eyebrow={member.memberNumber}
        actions={
          canWrite && gym && !edit ? (
            <Button variant="tonal" onClick={() => setEdit(true)}>
              Edit profile
            </Button>
          ) : null
        }
      />
      {canRegister && (
        <div className="max-w-sm">
          <Select
            label={
              tenant.isOwner
                ? 'Branch for profile changes and registration'
                : 'Branch for registration'
            }
            value={gym?.gymId ?? ''}
            onChange={(e) => {
              setEdit(false);
              setTarget(e.currentTarget.value);
            }}
          >
            <option value="">Select a branch</option>
            {active.map((item) => (
              <option key={item.gymId} value={item.gymId}>
                {item.gymName}
              </option>
            ))}
          </Select>
        </div>
      )}
      {edit && gym ? (
        <MemberForm
          key={`${gym.gymId}:${member.version}`}
          tenantId={tenant.tenantId}
          gymId={gym.gymId}
          member={member}
          onSaved={() => setEdit(false)}
          onCancel={() => setEdit(false)}
        />
      ) : (
        <Card>
          <DescriptionList>
            <DescriptionTerm>Mobile number</DescriptionTerm>
            <DescriptionDetail>{shown(member.phoneNumber)}</DescriptionDetail>
            <DescriptionTerm>Emergency phone</DescriptionTerm>
            <DescriptionDetail>{shown(member.emergencyPhoneNumber)}</DescriptionDetail>
            {member.dateOfBirth && (
              <>
                <DescriptionTerm>Date of birth</DescriptionTerm>
                <DescriptionDetail>{member.dateOfBirth}</DescriptionDetail>
              </>
            )}
            {member.gender && (
              <>
                <DescriptionTerm>Gender</DescriptionTerm>
                <DescriptionDetail className="capitalize">{member.gender}</DescriptionDetail>
              </>
            )}
            {typeof member.heightCm === 'number' && (
              <>
                <DescriptionTerm>Height</DescriptionTerm>
                <DescriptionDetail>{member.heightCm} cm</DescriptionDetail>
              </>
            )}
            {typeof member.weightKg === 'number' && (
              <>
                <DescriptionTerm>Weight</DescriptionTerm>
                <DescriptionDetail>{member.weightKg} kg</DescriptionDetail>
              </>
            )}
          </DescriptionList>
        </Card>
      )}
      <h2 className="text-lg font-semibold">Branch registrations</h2>
      {member.registrations.length === 0 && (
        <p className="text-sm text-muted">No registrations to show.</p>
      )}
      {member.registrations.map((registration) => (
        <RegistrationCard key={registration.id} registration={registration} />
      ))}
      {canRegister && gym && !isLinked && (
        <ExistingRegistration
          key={gym.gymId}
          memberId={member.id}
          tenantId={tenant.tenantId}
          gymId={gym.gymId}
          gymName={gym.gymName}
          onSaved={() => void navigate(`?branch=${gym.gymId}`, { replace: true })}
        />
      )}
    </div>
  );
}

function ExistingRegistration({
  tenantId,
  gymId,
  gymName,
  memberId,
  onSaved,
}: {
  tenantId: string;
  gymId: string;
  gymName: string;
  memberId: string;
  onSaved: () => void;
}) {
  const register = useRegisterExistingMember(tenantId, gymId);

  return (
    <Card>
      <form
        className="flex max-w-sm flex-col items-start gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          register.mutate({ memberId }, { onSuccess: onSaved });
        }}
      >
        <h3 className="font-semibold">Register at {gymName}</h3>
        <MemberError error={register.error} />
        <Button type="submit" loading={register.isPending}>
          Submit for approval
        </Button>
      </form>
    </Card>
  );
}

const approvalTargets: Record<string, string[]> = {
  pending: ['approved'],
  suspended: ['approved'],
};
const managementTargets: Record<string, string[]> = {
  pending: ['rejected', 'closed'],
  approved: ['suspended', 'closed'],
  suspended: ['closed'],
  rejected: ['pending'],
};
const actionLabels: Record<string, string> = {
  approved: 'Approve registration',
  rejected: 'Reject registration',
  suspended: 'Suspend registration',
  closed: 'Close registration',
  pending: 'Return to pending',
};

function RegistrationCard({ registration }: { registration: RegistrationDto }) {
  const tenant = useCurrentTenant();
  const { branches } = useBranchScope();
  const [historyOpen, setHistoryOpen] = useState(false);
  const { gymId, status } = registration;
  const history = useMemberRegistrationHistory(
    tenant.tenantId,
    gymId,
    registration.id,
    historyOpen,
  );
  const active =
    tenant.tenantStatus === 'active' &&
    branches.some((branch) => branch.gymId === gymId && branch.gymStatus === 'active');
  const targets = active
    ? [
        ...(canInGym(tenant, gymId, 'registrations.approve')
          ? (approvalTargets[status] ?? [])
          : []),
        ...(canInGym(tenant, gymId, 'registrations.manage')
          ? (managementTargets[status] ?? [])
          : []),
      ]
    : [];

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{registration.gymName}</h3>
        <RegistrationBadge status={status} />
      </div>
      <DescriptionList>
        <DescriptionTerm>Submitted</DescriptionTerm>
        <DescriptionDetail>{showMemberDate(registration.registeredAt)}</DescriptionDetail>
        {registration.approvedAt && (
          <>
            <DescriptionTerm>Approved</DescriptionTerm>
            <DescriptionDetail>
              {registration.approvedBy ?? registration.approvedByEmployeeId} ·{' '}
              {showMemberDate(registration.approvedAt)}
            </DescriptionDetail>
          </>
        )}
        {registration.reason && (
          <>
            <DescriptionTerm>Reason</DescriptionTerm>
            <DescriptionDetail>{registration.reason}</DescriptionDetail>
          </>
        )}
      </DescriptionList>
      {targets.length > 0 && (
        <RegistrationAction
          key={registration.version}
          registration={registration}
          targets={targets}
        />
      )}
      <Button
        type="button"
        variant="tonal"
        className="self-start"
        aria-expanded={historyOpen}
        loading={historyOpen && history.isFetching}
        onClick={() => setHistoryOpen(!historyOpen)}
      >
        {historyOpen ? 'Hide history' : 'View history'}
      </Button>
      {historyOpen && <RegistrationHistory history={history} />}
    </Card>
  );
}

function RegistrationAction({
  registration,
  targets,
}: {
  registration: RegistrationDto;
  targets: string[];
}) {
  const tenant = useCurrentTenant();
  const [status, setStatus] = useState('');
  const [reason, setReason] = useState('');
  const change = useChangeMemberRegistrationStatus(
    tenant.tenantId,
    registration.gymId,
    registration.id,
  );
  const requiresReason = status === 'rejected' || status === 'suspended';

  function apply(event: FormEvent) {
    event.preventDefault();
    change.mutate({
      status,
      reason: requiresReason ? reason.trim() : null,
      expectedVersion: registration.version,
    });
  }

  return (
    <form
      onSubmit={apply}
      className="flex max-w-sm flex-col items-start gap-2 border-t border-line pt-3"
    >
      <Select
        label="Registration action"
        value={status}
        onChange={(e) => {
          setStatus(e.currentTarget.value);
          setReason('');
        }}
      >
        <option value="">Select an action</option>
        {targets.map((target) => (
          <option key={target} value={target}>
            {actionLabels[target]}
          </option>
        ))}
      </Select>
      {requiresReason && (
        <TextField
          label="Reason"
          required
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.currentTarget.value)}
        />
      )}
      <MemberError error={change.error} />
      {status && (
        <Button
          type="submit"
          loading={change.isPending}
          disabled={requiresReason && !reason.trim()}
        >
          {actionLabels[status]}
        </Button>
      )}
    </form>
  );
}

function RegistrationHistory({
  history,
}: {
  history: ReturnType<typeof useMemberRegistrationHistory>;
}) {
  if (history.isPending) return <Skeleton className="h-16" />;
  if (history.isError) return <MemberError error={history.error} />;
  if (!history.data.length) return <p className="text-sm text-muted">No history recorded.</p>;
  return (
    <ol className="space-y-3 border-l border-line pl-4 text-sm">
      {history.data.map((entry, index) => (
        <li key={`${entry.occurredAt}:${index}`}>
          <p className="font-medium">{registrationLabels[entry.status] ?? entry.status}</p>
          <p className="text-muted">
            {entry.employeeName} · {showMemberDate(entry.occurredAt)}
          </p>
          {entry.reason && <p>{entry.reason}</p>}
        </li>
      ))}
    </ol>
  );
}
