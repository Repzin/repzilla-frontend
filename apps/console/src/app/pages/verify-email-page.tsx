import { useState } from 'react';
import { Navigate } from 'react-router';
import { MailCheck } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { endSession, useAuth, useConsoleSession } from '@repzin/auth';
import { qk } from '@repzin/api';
import { Banner, Button } from '@repzin/ui';
import { AuthLayout } from '../layouts/auth-layout';

export function VerifyEmailPage() {
  const session = useConsoleSession();
  const { getAccessToken } = useAuth();
  const queryClient = useQueryClient();
  const [checking, setChecking] = useState(false);
  const [stillUnverified, setStillUnverified] = useState(false);

  if (['operator', 'invited', 'not-operator'].includes(session.kind))
    return <Navigate to="/" replace />;

  const email = session.kind === 'unverified' ? session.email : null;

  const refresh = async () => {
    setChecking(true);
    setStillUnverified(false);
    try {
      // The server reads email_verified from the token, so the token must be refreshed first.
      await getAccessToken({ forceRefresh: true });
      await queryClient.invalidateQueries({ queryKey: qk.platformMe() });
      setStillUnverified(true);
    } catch {
      setStillUnverified(true);
    } finally {
      setChecking(false);
    }
  };

  return (
    <AuthLayout tagline="One more step.">
      <div className="flex flex-col gap-2">
        <span className="inline-flex size-14 items-center justify-center rounded-card bg-surface-2 text-muted">
          <MailCheck aria-hidden className="size-7" />
        </span>
        <h1 className="font-display text-[30px] leading-[1.1] font-extrabold tracking-[-0.028em]">
          Check your inbox.
        </h1>
        <p className="text-[15px] text-muted">
          We sent a verification link{email ? ` to ${email}` : ''}. Open it, then come back here.
        </p>
      </div>
      {stillUnverified && session.kind === 'unverified' ? (
        <Banner tone="warning">
          We couldn&apos;t confirm it yet. Check the link and try again.
        </Banner>
      ) : null}
      <div className="flex flex-col gap-3">
        <Button size="lg" block loading={checking} onClick={() => void refresh()}>
          I&apos;ve verified it
        </Button>
        <Button size="lg" block variant="tonal" onClick={() => endSession('user')}>
          Sign out
        </Button>
      </div>
    </AuthLayout>
  );
}
