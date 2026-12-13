import { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { NavLink, useNavigate, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { errorMessage, isApiError, platformMeQuery } from '@repzin/api';
import { asInstant, formatDate, useDebouncedValue } from '@repzin/lib';
import {
  Banner,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  ListGroup,
  Table,
  TBody,
  Td,
  Th,
  THead,
  Tr,
  VisuallyHidden,
  useIsDesktop,
  ListRow,
  Modal,
  PageHeader,
  Pagination,
  Skeleton,
  StatusBadge,
  TextField,
  UnderlineTabs,
  toast,
  type StatusTone,
} from '@repzin/ui';
import { buildParams, parseOperatorParams } from '../../shared/list-params';
import { OPERATOR_PAGE_SIZE, useDisableOperator, useInviteOperator, useOperators } from './api';

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'invited', label: 'Invited' },
  { key: 'disabled', label: 'Disabled' },
] as const;

const TONE: Record<string, StatusTone> = {
  active: 'active',
  invited: 'pending',
  expired: 'suspended',
  disabled: 'rejected',
  revoked: 'rejected',
};

export function OperatorsPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const desktop = useIsDesktop();
  const { status, q, page } = parseOperatorParams(params);
  const [text, setText] = useState(q ?? '');
  const debounced = useDebouncedValue(text, 300);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [target, setTarget] = useState<{ id: string; name: string; version: number } | null>(null);
  const [disableError, setDisableError] = useState<string | null>(null);
  const me = useQuery(platformMeQuery());
  const disable = useDisableOperator();

  useEffect(() => {
    const next = debounced.trim().slice(0, 100) || undefined;
    if (next === q) return;
    setParams(buildParams({ status, q: next }), { replace: true });
  }, [debounced, q, status, setParams]);

  const list = useOperators({ status, q, page, pageSize: OPERATOR_PAGE_SIZE });
  const pageCount = Math.max(1, Math.ceil((list.data?.total ?? 0) / OPERATOR_PAGE_SIZE));
  const myId = me.data?.operator?.id;

  const confirmDisable = () => {
    if (!target) return;
    setDisableError(null);
    disable.mutate(
      { operatorId: target.id, expectedVersion: target.version },
      {
        onSuccess: () => {
          toast.success(`${target.name} disabled`);
          setTarget(null);
        },
        onError: (error) => {
          setDisableError(
            isApiError(error) && error.code === 'operator.last_active'
              ? errorMessage(error)
              : isApiError(error) &&
                  ['resource.version_conflict', 'operator.invalid_transition'].includes(error.code)
                ? 'This operator changed while you were looking. The list has been refreshed. Try again.'
                : errorMessage(error),
          );
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Operators."
        actions={
          <Button onClick={() => setInviteOpen(true)}>
            <Plus aria-hidden /> Invite operator
          </Button>
        }
      />
      <UnderlineTabs
        label="Operator status"
        groupId="operator-status"
        value={status ?? 'all'}
        tabs={TABS.map((t) => ({
          key: t.key,
          label: t.label,
          link: (
            <NavLink
              to={`/operators?${buildParams({ status: t.key === 'all' ? undefined : t.key, q })}`}
            />
          ),
        }))}
      />
      <TextField
        label="Search operators"
        hideLabel
        leadingIcon={<Search aria-hidden />}
        placeholder="Search name or email"
        maxLength={100}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {list.isPending ? (
        <Skeleton className="h-40" />
      ) : list.isError ? (
        <ErrorState
          title="Couldn't load operators"
          message="Check your connection and try again."
          onRetry={() => void list.refetch()}
        />
      ) : list.data.items.length === 0 ? (
        <EmptyState title={q ? `No operators match "${q}"` : 'No operators here'} />
      ) : desktop ? (
        <Table>
          <THead>
            <Tr>
              <Th>Operator</Th>
              <Th>Email</Th>
              <Th>Status</Th>
              <Th>
                <VisuallyHidden>Manage</VisuallyHidden>
              </Th>
            </Tr>
          </THead>
          <TBody>
            {list.data.items.map((op) => (
              <Tr key={op.id}>
                <Td className="font-medium">{op.name}</Td>
                <Td>
                  <span className="block">{op.email ?? '—'}</span>
                  {op.status === 'invited' && op.invitationExpiresAt ? (
                    <span className="block text-xs text-muted">
                      expires {formatDate(asInstant(op.invitationExpiresAt))}
                    </span>
                  ) : null}
                </Td>
                <Td>
                  <StatusBadge tone={TONE[op.status] ?? 'neutral'}>
                    {op.status === 'expired' ? 'Invite expired' : op.status}
                  </StatusBadge>
                </Td>
                <Td className="text-right">
                  {op.status === 'active' && op.id !== myId ? (
                    <Button
                      size="sm"
                      variant="dangerTonal"
                      aria-label={`Disable ${op.name}`}
                      onClick={() => {
                        setDisableError(null);
                        setTarget({ id: op.id, name: op.name, version: op.version });
                      }}
                    >
                      Disable
                    </Button>
                  ) : null}
                </Td>
              </Tr>
            ))}
          </TBody>
        </Table>
      ) : (
        <ListGroup>
          {list.data.items.map((op) => (
            <ListRow
              key={op.id}
              title={op.name}
              subtitle={`${op.email ?? '—'}${
                op.status === 'invited' && op.invitationExpiresAt
                  ? ` · expires ${formatDate(asInstant(op.invitationExpiresAt))}`
                  : ''
              }`}
              trailing={
                <span className="flex items-center gap-2">
                  <StatusBadge tone={TONE[op.status] ?? 'neutral'}>
                    {op.status === 'expired' ? 'Invite expired' : op.status}
                  </StatusBadge>
                  {op.status === 'active' && op.id !== myId ? (
                    <Button
                      size="sm"
                      variant="dangerTonal"
                      onClick={() => {
                        setDisableError(null);
                        setTarget({ id: op.id, name: op.name, version: op.version });
                      }}
                    >
                      Disable
                    </Button>
                  ) : null}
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
          onPageChange={(p) => void navigate(`/operators?${buildParams({ status, q, page: p })}`)}
          labels={{ previous: 'Previous', next: 'Next', summary: (p, n) => `Page ${p} of ${n}` }}
        />
      ) : null}

      <ConfirmDialog
        open={target !== null}
        onOpenChange={(open) => !open && setTarget(null)}
        title={`Disable ${target?.name ?? ''}?`}
        description={disableError ?? 'They lose console access immediately.'}
        confirmLabel="Disable"
        tone="danger"
        pending={disable.isPending}
        onConfirm={confirmDisable}
      />
      <InviteDialog open={inviteOpen} onOpenChange={setInviteOpen} />
    </div>
  );
}

function InviteDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const invite = useInviteOperator();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const done = () => {
    setName('');
    setEmail('');
    onOpenChange(false);
  };

  const submit = () => {
    setEmailError(null);
    setBanner(null);
    if (name.trim() === '' || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setEmailError(
        name.trim() === '' ? 'Enter a name and email.' : 'Enter a valid email address.',
      );
      return;
    }
    invite.mutate(
      { name: name.trim(), email: email.trim() },
      {
        onSuccess: (res) => {
          toast.success(
            res.sentByEmail
              ? 'Invitation sent.'
              : res.existingAccount
                ? 'They already have an account and will see the invitation when they sign in.'
                : 'Operator added.',
          );
          done();
        },
        onError: (error) => {
          if (isApiError(error) && error.code === 'invitation.not_sent') {
            // TODO(B-27): no resend for operators yet.
            toast.warning(
              "Operator added, but the email couldn't be sent. Ask an engineer to resend it.",
            );
            done();
          } else if (isApiError(error) && error.code === 'operator.already_exists') {
            setEmailError('An operator with this email already exists.');
          } else {
            setBanner(errorMessage(error));
          }
        },
      },
    );
  };

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Invite an operator"
      dismissible={!invite.isPending}
    >
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {banner ? <Banner tone="danger">{banner}</Banner> : null}
        <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <TextField
          label="Work email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={emailError ?? undefined}
        />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="tonal" disabled={invite.isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" loading={invite.isPending}>
            Send invite
          </Button>
        </div>
      </form>
    </Modal>
  );
}
