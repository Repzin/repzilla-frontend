import { CirclePause, CircleX, CircleCheck, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { asInstant, formatDate } from '@repzin/lib';
import {
  Button,
  Fab,
  Hero,
  MiniStat,
  PageHeader,
  Skeleton,
  StatTile,
  ErrorState,
} from '@repzin/ui';
import { useOperators } from '../../features/operators/api';
import { tenantCountsQuery, tenantListQuery } from '../../features/businesses/api';

const OLDEST_PAGE = { status: 'provisioning', page: 1, pageSize: 100 } as const;

function greeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-LK', {
      hour: 'numeric',
      hour12: false,
      timeZone: 'Asia/Colombo',
    }).format(new Date()),
  );
  if (hour < 12) return 'Good morning.';
  if (hour < 17) return 'Good afternoon.';
  return 'Good evening.';
}

/** The console home: exactly 3 queries (counts, the provisioning page, operators). */
export function ConsoleHome() {
  const navigate = useNavigate();
  const counts = useQuery(tenantCountsQuery());
  const queue = useQuery({
    ...tenantListQuery(OLDEST_PAGE),
    enabled: counts.isSuccess ? counts.data.provisioning <= 100 : true,
  });
  const operators = useOperators({ page: 1, pageSize: 1 });

  const c = counts.data;
  const waiting = c?.provisioning;
  const dash = '—';

  const items = queue.data?.items ?? [];
  const oldest = items
    .map((i) => i.submittedAt)
    .filter((d): d is string => d !== null)
    .sort()[0];
  const tooMany = (waiting ?? 0) > 100;
  const bySelf = items.filter((i) => i.origin !== 'platform').length;
  const byOperator = items.length - bySelf;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={greeting()}
        dim={waiting === undefined ? undefined : `${waiting} to review.`}
        actions={
          <Button className="max-md:hidden" onClick={() => void navigate('/businesses/new')}>
            <Plus aria-hidden /> New business
          </Button>
        }
      />

      {counts.isError ? (
        <ErrorState
          title="Couldn't load the counts"
          message="Showing — until it loads."
          onRetry={() => void counts.refetch()}
        />
      ) : null}

      <Hero
        label="Review queue"
        cta={
          <Button variant="accent" asChild>
            <Link to="/businesses?status=provisioning">Start reviewing</Link>
          </Button>
        }
      >
        {counts.isPending ? (
          <Skeleton className="h-9 w-40" />
        ) : (
          <p className="font-display text-4xl font-extrabold tabular-nums">
            {waiting === undefined ? dash : `${waiting} waiting`}
          </p>
        )}
        {!tooMany && oldest ? (
          <p className="text-sm">
            Oldest submitted {formatDate(asInstant(oldest))} · {bySelf} self sign-up · {byOperator}{' '}
            by operator
          </p>
        ) : null}
      </Hero>

      <div className="grid grid-cols-3 gap-3">
        <StatTile
          label="Active"
          tone="lime"
          icon={<CircleCheck />}
          value={c ? c.active : dash}
          link={<Link to="/businesses?status=active" />}
        />
        <StatTile
          label="Suspended"
          tone="amber"
          icon={<CirclePause />}
          value={c ? c.suspended : dash}
          link={<Link to="/businesses?status=suspended" />}
        />
        <StatTile
          label="Rejected"
          tone="coral"
          icon={<CircleX />}
          value={c ? c.rejected : dash}
          link={<Link to="/businesses?status=rejected" />}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <MiniStat label="Businesses" value={c ? c.total : dash} />
        <MiniStat label="Operators" value={operators.data ? operators.data.total : dash} />
      </div>
      {/* TODO(B-21): "Reviewed this week". TODO(B-15): "Invites". No endpoint gives them. */}

      <Fab
        label="New business"
        className="fixed right-5 bottom-24 md:hidden"
        onClick={() => void navigate('/businesses/new')}
      >
        <Plus />
      </Fab>
    </div>
  );
}
