import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { isApiError, type PlatformTenantDetailDto } from '@repzin/api';
import { asInstant, formatDate, formatDateTime, formatLkr, formatPhone } from '@repzin/lib';
import {
  Banner,
  Button,
  Card,
  DescriptionDetail,
  DescriptionList,
  DescriptionTerm,
  ErrorState,
  PageHeader,
  Skeleton,
  StatusBadge,
} from '@repzin/ui';
import { useOperatorNames } from '../../shared/operator-names';
import { useSupportModeStore } from '../../shared/support-mode/support-mode.store';
import { SupportReasonDialog } from '../../shared/support-mode/support-reason-dialog';
import { usePlatformTenant, type LifecycleAction } from './api';
import { describeAudit } from './audit';
import { BranchRelays } from './branch-relays';
import { BranchTerminals } from './branch-terminals';
import { LifecycleDialog } from './lifecycle-dialogs';
import { actionsFor, isReadyToActivate } from './readiness';
import { TenantStatusBadge } from './status-badge';
import { originLabel } from './status';

/** Matches the API's `AuditActorKind` strings (`employee`, `platform_operator`, `system`). */
const ACTOR: Record<string, string> = {
  platform_operator: 'Repzin operator',
  employee: 'Owner/staff',
  system: 'System',
};
const actor = (kind: string) => ACTOR[kind] ?? 'System';
const phone = (p: string | null) => (p ? formatPhone(p) : '—');
const date = (d: string | null) => (d ? formatDate(asInstant(d)) : '—');

export function BusinessDetailPage() {
  const { tenantId = '' } = useParams();
  const query = usePlatformTenant(tenantId);
  const [dialog, setDialog] = useState<LifecycleAction | null>(null);
  const [conflict, setConflict] = useState(false);

  if (query.isError) {
    const missing = isApiError(query.error) && query.error.status === 404;
    return (
      <div className="flex flex-col gap-4">
        <ErrorState
          title={missing ? "This business doesn't exist" : "Couldn't load this business"}
          message={
            missing ? 'It may have been removed, or the link is wrong.' : 'Try again in a moment.'
          }
          {...(missing ? {} : { onRetry: () => query.refetch() })}
        />
      </div>
    );
  }
  const detail = query.data;
  if (!detail) return <Skeleton className="h-64" />;
  return (
    <Detail
      detail={detail}
      busy={query.isFetching}
      dialog={dialog}
      setDialog={setDialog}
      conflict={conflict}
      setConflict={setConflict}
      refetch={() => void query.refetch()}
    />
  );
}

function Detail({
  detail,
  busy,
  dialog,
  setDialog,
  conflict,
  setConflict,
  refetch,
}: {
  detail: PlatformTenantDetailDto;
  busy: boolean;
  dialog: LifecycleAction | null;
  setDialog: (a: LifecycleAction | null) => void;
  conflict: boolean;
  setConflict: (v: boolean) => void;
  refetch: () => void;
}) {
  const [now] = useState(() => new Date());
  const navigate = useNavigate();
  const location = useLocation();
  // A redirect from a support route (reload, pasted link) arrives asking for the reason dialog.
  const [supportOpen, setSupportOpen] = useState(
    () => (location.state as { openSupport?: boolean } | null)?.openSupport === true,
  );
  const canSupport = detail.status === 'active' || detail.status === 'suspended';
  // One list request (not one per event), and only when an event was done by an operator.
  const operatorNames = useOperatorNames(
    detail.recentAuditEvents.some((e) => e.actorPlatformOperatorId),
  );
  const actions = actionsFor(detail.status);
  const provisioning = detail.status === 'provisioning';
  const readiness = provisioning ? isReadyToActivate(detail.owners, now) : null;
  const notReady = readiness === 'not-ready';
  const reasonId = 'activate-blocked';
  const refreshing = busy && !conflict;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={detail.name}
        dim={detail.tenantCode}
        actions={
          <>
            <TenantStatusBadge status={detail.status} size="lg" />
            {canSupport ? (
              <Button size="sm" variant="tonal" onClick={() => setSupportOpen(true)}>
                Open in support mode
              </Button>
            ) : null}
            {actions.includes('activate') ? (
              <Button
                size="sm"
                variant="accent"
                disabled={notReady || refreshing}
                aria-describedby={notReady ? reasonId : undefined}
                onClick={() => setDialog('activate')}
              >
                Activate
              </Button>
            ) : null}
            {actions.includes('reject') ? (
              <Button
                size="sm"
                variant="dangerTonal"
                disabled={refreshing}
                onClick={() => setDialog('reject')}
              >
                Reject
              </Button>
            ) : null}
            {actions.includes('edit') ? (
              <Button size="sm" variant="tonal" asChild>
                <Link to={`/businesses/${detail.id}/edit`}>Edit application</Link>
              </Button>
            ) : null}
            {actions.includes('suspend') ? (
              <Button
                size="sm"
                variant="dangerTonal"
                disabled={refreshing}
                onClick={() => setDialog('suspend')}
              >
                Suspend
              </Button>
            ) : null}
            {actions.includes('restore') ? (
              <Button size="sm" disabled={refreshing} onClick={() => setDialog('restore')}>
                Restore
              </Button>
            ) : null}
          </>
        }
      />

      {conflict ? (
        <Banner tone="warning">
          This business changed while you were looking. Check its status and try again.
        </Banner>
      ) : null}
      {detail.statusReason ? <Banner tone="info">Reason: {detail.statusReason}</Banner> : null}
      {readiness === 'ready' ? <Banner tone="success">Ready to activate.</Banner> : null}
      {readiness === 'invited' ? (
        <Banner tone="info">
          The owner hasn't accepted yet. You can still activate; they'll get access when they
          accept.
        </Banner>
      ) : null}
      {notReady ? (
        <Banner tone="warning" id={reasonId}>
          The owner's invitation has expired. Ask them to sign up again, or create the business for
          them.
        </Banner>
      ) : null}
      {!['provisioning', 'active', 'suspended', 'rejected'].includes(detail.status) ? (
        <Banner tone="info">
          This business has a status we don't recognise. No actions are available.
        </Banner>
      ) : null}

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Application</h2>
        <DescriptionList>
          <DescriptionTerm>Contact email</DescriptionTerm>
          <DescriptionDetail>{detail.contactEmail ?? '—'}</DescriptionDetail>
          <DescriptionTerm>Contact phone</DescriptionTerm>
          <DescriptionDetail>{phone(detail.contactPhone)}</DescriptionDetail>
          <DescriptionTerm>Registration fee</DescriptionTerm>
          <DescriptionDetail>{formatLkr(detail.registrationFeeAmount)}</DescriptionDetail>
          <DescriptionTerm>Origin</DescriptionTerm>
          <DescriptionDetail>{originLabel(detail.origin)}</DescriptionDetail>
          <DescriptionTerm>Submitted</DescriptionTerm>
          <DescriptionDetail>{date(detail.submittedAt)}</DescriptionDetail>
          <DescriptionTerm>Activated</DescriptionTerm>
          <DescriptionDetail>{date(detail.activatedAt)}</DescriptionDetail>
        </DescriptionList>
      </Card>

      <Card className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Owner and branch</h2>
        {detail.owners.map((o) => (
          <div key={o.id} className="flex flex-col gap-1">
            <p className="font-medium">
              {o.name}{' '}
              <StatusBadge tone={o.status === 'active' ? 'active' : 'pending'}>
                {o.status}
              </StatusBadge>
            </p>
            <p className="text-sm text-muted">
              {o.email ?? '—'} · {phone(o.phoneNumber)}
            </p>
            {o.status === 'invited' && o.invitationExpiresAt ? (
              <p className="text-sm text-muted">
                Invitation expires {formatDate(asInstant(o.invitationExpiresAt))}
              </p>
            ) : null}
          </div>
        ))}
        {detail.gyms.map((g) => (
          <div key={g.id} className="flex flex-col gap-1">
            <p className="font-medium">
              {g.gymName} <span className="font-mono text-sm text-muted">{g.gymCode}</span>
            </p>
            <p className="text-sm text-muted">
              {g.address ?? 'No address'} · {phone(g.phoneNumber)} · {g.status}
            </p>
            <BranchRelays tenantId={detail.id} gym={g} />
            <BranchTerminals tenantId={detail.id} gym={g} />
          </div>
        ))}
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Activity</h2>
        <ul className="flex flex-col divide-y divide-line">
          {detail.recentAuditEvents.map((e) => {
            const { label, tone } = describeAudit(e.action);
            const operator = e.actorPlatformOperatorId
              ? operatorNames.get(e.actorPlatformOperatorId)
              : undefined;
            return (
              <li
                key={e.id}
                className="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <StatusBadge tone={tone} className="w-fit">
                  {label}
                </StatusBadge>
                <span className="text-sm text-muted">
                  {formatDateTime(asInstant(e.occurredAt))} · {actor(e.actorKind)}
                  {operator ? ` (${operator})` : ''}
                </span>
                {/* TODO(B-16): ask the API for `actorName` on audit events to drop the operators lookup. */}
              </li>
            );
          })}
        </ul>
        {/* TODO(B-17): no paging for events yet. */}
        <p className="text-xs text-muted">Showing the latest 50 events.</p>
      </Card>

      {(['activate', 'reject', 'suspend', 'restore'] as const).map((action) => (
        <LifecycleDialog
          key={action}
          action={action}
          detail={detail}
          open={dialog === action}
          onOpenChange={(open) => setDialog(open ? action : null)}
          onConflict={() => {
            setConflict(true);
            refetch();
          }}
        />
      ))}

      <SupportReasonDialog
        open={supportOpen}
        onOpenChange={setSupportOpen}
        businessName={detail.name}
        suspended={detail.status === 'suspended'}
        onConfirm={(reason) => {
          useSupportModeStore.getState().enter(detail.id, reason);
          setSupportOpen(false);
          void navigate(`/businesses/${detail.id}/support/branches`);
        }}
      />
    </div>
  );
}
