import { useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { endSession } from '@repzin/auth';
import { meQuery } from '@repzin/api';
import { asInstant, formatDate, safeHref } from '@repzin/lib';
import { Banner, Button, Card, Hero, StatusBadge, toast } from '@repzin/ui';
import { env } from '../../env';
import { useDraftStore } from './draft.store';

const POLL_MS = 45_000;

/** `/onboarding/status`: pending review, not approved, and the hand-off once approved. */
export function StatusPage() {
  const navigate = useNavigate();
  const {
    data: me,
    refetch,
    isFetching,
  } = useQuery({
    ...meQuery(),
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
  });
  const submitted = useDraftStore((s) => s.submitted);
  const restore = useDraftStore((s) => s.restoreFromSubmitted);
  const clear = useDraftStore((s) => s.clear);

  const application = me?.application ?? null;
  const live =
    me?.tenants.find((t) => t.tenantId === application?.tenantId && t.tenantStatus === 'active') ??
    (application === null ? me?.tenants.find((t) => t.tenantStatus === 'active') : undefined);

  useEffect(() => {
    if (!live) return;
    clear();
    toast.success("You're live! Welcome to Repzin.");
    void navigate(`/b/${live.tenantCode}`, { replace: true });
  }, [live, clear, navigate]);

  if (!me) return null;
  if (!application && !live) return <Navigate to="/welcome" replace />;

  const name = submitted?.tenantName || 'Your business';
  const support = env.VITE_SUPPORT_EMAIL;

  if (application?.status === 'rejected') {
    const mailto = safeHref(`mailto:${support}`);
    return (
      <main className="mx-auto flex w-full max-w-xl flex-col gap-6 p-5 md:p-10">
        <StatusBadge tone="rejected">Not approved</StatusBadge>
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-[30px] leading-[1.1] font-extrabold tracking-[-0.028em]">
            We couldn't approve {submitted?.tenantName || 'your business'}.
          </h1>
          <p className="text-[15px] text-muted">Here's why. You can fix it and apply again.</p>
        </div>
        <Card className="flex flex-col gap-2">
          <h2 className="text-sm font-semibold text-muted">Reason from Repzin</h2>
          <p className="break-words whitespace-pre-wrap text-[15px]">
            {application.statusReason?.trim() || 'No reason was given.'}
          </p>
        </Card>
        <div className="flex flex-col gap-3">
          <Button
            size="lg"
            block
            onClick={() => {
              restore();
              void navigate('/onboarding/business');
            }}
          >
            Edit and apply again
          </Button>
          {mailto ? (
            <Button size="lg" block variant="tonal" asChild>
              <a href={mailto}>Contact support</a>
            </Button>
          ) : null}
          <Button size="lg" block variant="ghost" onClick={() => endSession('user')}>
            Sign out
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-6 p-5 md:p-10">
      <Hero label="Pending review">
        <h1 className="font-display text-[30px] leading-[1.1] font-extrabold tracking-[-0.028em]">
          {name} is with our team.
        </h1>
        <p className="text-[15px]">We'll email {me.email ?? 'you'} when you're live.</p>
      </Hero>
      <ol className="flex flex-col gap-4">
        <li>
          <p className="font-semibold">Application submitted</p>
          <p className="text-sm text-muted">
            {submitted?.submittedAt ? formatDate(asInstant(submitted.submittedAt)) : 'Received'}
          </p>
        </li>
        <li aria-current="step">
          <p className="font-semibold">Review by Repzin</p>
          <p className="text-sm text-muted">In progress. This page updates by itself.</p>
        </li>
        <li>
          <p className="font-semibold text-muted">Your business goes live</p>
        </li>
      </ol>
      <Banner tone="info">
        Spotted a mistake? Our team can fix it during review. Contact {support}
      </Banner>
      <Button size="lg" block loading={isFetching} onClick={() => void refetch()}>
        Check again
      </Button>
      <Button size="lg" block variant="ghost" onClick={() => endSession('user')}>
        Sign out
      </Button>
    </main>
  );
}
