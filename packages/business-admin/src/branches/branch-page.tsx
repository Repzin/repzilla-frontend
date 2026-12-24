import { useState } from 'react';
import { Building2 } from 'lucide-react';
import { Link, useParams } from 'react-router';
import {
  errorMessage,
  isApiError,
  useEmployees,
  useGyms,
  useSetGymStatus,
  type GymDto,
} from '@repzin/api';
import { formatPhone } from '@repzin/lib';
import {
  Banner,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
  StatusBadge,
} from '@repzin/ui';
import { useBusinessAdmin } from '../context';
import { roleSummary } from '../staff/employee-info';
import { isSuspendedError, useAdminWrite } from '../use-admin-write';
import { GymEnrollmentMethod } from './gym-enrollment-method';
import { GymForm } from './gym-form';

export function BranchPage() {
  const { gymId = '' } = useParams();
  const { tenantId, path } = useBusinessAdmin();
  const query = useGyms(tenantId);

  if (query.isError) {
    return (
      <ErrorState
        title="Couldn't load this branch"
        message="Try again in a moment."
        onRetry={() => query.refetch()}
      />
    );
  }
  if (!query.data) return <Skeleton className="h-64" />;
  const gym = query.data.find((g) => g.id === gymId);
  if (!gym) {
    return (
      <EmptyState
        icon={<Building2 />}
        title="We couldn't find this branch"
        description="It may have been removed, or belong to another business."
        action={
          <Button variant="tonal" asChild>
            <Link to={path('branches')}>See all branches</Link>
          </Button>
        }
      />
    );
  }
  const activeCount = query.data.filter((g) => g.status === 'active').length;
  return <Branch gym={gym} activeCount={activeCount} />;
}

function Branch({ gym, activeCount }: { gym: GymDto; activeCount: number }) {
  const active = gym.status === 'active';
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={gym.gymName}
        dim={gym.gymCode}
        actions={
          active ? (
            <StatusBadge tone="active" size="lg">
              Active
            </StatusBadge>
          ) : (
            <StatusBadge tone="neutral" size="lg">
              {gym.status === 'inactive' ? 'Inactive' : 'Unknown'}
            </StatusBadge>
          )
        }
      />
      <Card className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Details</h2>
        <div className="max-w-xl">
          <GymForm key={gym.version} gym={gym} />
        </div>
      </Card>
      <GymEnrollmentMethod key={gym.version} gym={gym} />
      <BranchStaff gym={gym} />
      <BranchStatus gym={gym} activeCount={activeCount} />
    </div>
  );
}

const PREVIEW = 5;

function BranchStaff({ gym }: { gym: GymDto }) {
  const { tenantId, path } = useBusinessAdmin();
  const list = useEmployees(tenantId, {
    q: undefined,
    status: undefined,
    gymId: gym.id,
    page: 1,
    pageSize: PREVIEW,
  });
  // Someone who can manage branches may not be allowed to see staff: then show nothing.
  if (list.isError) return null;
  const total = list.data?.total ?? 0;
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Staff at this branch</h2>
        {total > 0 ? (
          <Button variant="ghost" size="sm" asChild>
            <Link to={`${path('staff')}?gymId=${gym.id}`}>View all ({total})</Link>
          </Button>
        ) : null}
      </div>
      {list.isPending ? (
        <Skeleton className="h-16" />
      ) : list.data.items.length === 0 ? (
        <p className="text-muted">No one is assigned here yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {list.data.items.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 py-2">
              <Link to={path(`staff/${e.id}`)} className="font-medium hover:underline">
                {e.name}
              </Link>
              <span className="truncate text-sm text-muted">
                {e.phoneNumber ? `${formatPhone(e.phoneNumber)} · ` : ''}
                {roleSummary(e)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-sm text-muted">Owners work at every branch, so they aren&apos;t listed.</p>
    </Card>
  );
}

function BranchStatus({ gym, activeCount }: { gym: GymDto; activeCount: number }) {
  const { tenantId, canWrite } = useBusinessAdmin();
  const write = useAdminWrite();
  const setStatus = useSetGymStatus(tenantId, gym.id);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!canWrite) return null;

  const active = gym.status === 'active';
  const lastActive = active && activeCount <= 1;

  const change = async (action: 'activate' | 'deactivate') => {
    setError(null);
    try {
      await write.withSupportRetry(() =>
        setStatus.mutateAsync({ action, expectedVersion: gym.version }),
      );
      write.saved(action === 'activate' ? 'Branch activated' : 'Branch deactivated');
    } catch (e) {
      if (isSuspendedError(e)) {
        write.refreshAfterSuspend();
        setError('This business is suspended. Changes are turned off.');
      } else if (isApiError(e) && e.code === 'resource.version_conflict') {
        setError('This branch changed. Check its details and try again.');
      } else {
        setError(errorMessage(e));
      }
    } finally {
      setConfirm(false);
    }
  };

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">Branch status</h2>
      {error ? <Banner tone="danger">{error}</Banner> : null}
      {active ? (
        <>
          <p className="text-muted">
            Deactivating stops new registrations, sales and check-ins at this branch. History stays.
          </p>
          <div>
            <Button
              variant="dangerTonal"
              disabled={lastActive || setStatus.isPending}
              onClick={() => setConfirm(true)}
            >
              Deactivate branch
            </Button>
          </div>
          {lastActive ? (
            <p className="text-sm text-muted">A business needs at least one active branch.</p>
          ) : null}
        </>
      ) : (
        <>
          <p className="text-muted">This branch is inactive. Activate it to use it again.</p>
          <div>
            <Button
              variant="tonal"
              loading={setStatus.isPending}
              onClick={() => change('activate')}
            >
              Activate branch
            </Button>
          </div>
        </>
      )}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Deactivate ${gym.gymName}?`}
        description="New registrations, sales and check-ins at this branch stop. History stays."
        confirmLabel="Deactivate"
        tone="danger"
        pending={setStatus.isPending}
        onConfirm={() => change('deactivate')}
      />
    </Card>
  );
}
