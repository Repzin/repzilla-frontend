import { useState } from 'react';
import { Navigate } from 'react-router';
import { signedOutReasonKey, useAuth, usePortalSession } from '@repzin/auth';
import { Banner, Button } from '@repzin/ui';
import { AuthLayout } from '../layouts/auth-layout';

const MESSAGES: Record<string, string> = {
  expired: 'Your session ended. Please sign in again.',
  idle: 'You were signed out after 30 minutes of inactivity.',
};

function takeSignedOutMessage(): string | null {
  try {
    const reason = sessionStorage.getItem(signedOutReasonKey('portal'));
    sessionStorage.removeItem(signedOutReasonKey('portal'));
    return reason ? (MESSAGES[reason] ?? null) : null;
  } catch {
    return null;
  }
}

export function SignInPage() {
  const { signIn, signUp } = useAuth();
  const session = usePortalSession();
  const [message] = useState(takeSignedOutMessage);

  if (session.kind === 'member' || session.kind === 'unverified')
    return <Navigate to="/" replace />;

  return (
    <AuthLayout tagline="Run your gym. Not your spreadsheets.">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[30px] leading-[1.1] font-extrabold tracking-[-0.028em]">
          Welcome to Repzin.
        </h1>
        <p className="text-[15px] text-muted">Sign in to manage your business.</p>
      </div>
      {message ? <Banner tone="info">{message}</Banner> : null}
      <div className="flex flex-col gap-3">
        <Button size="lg" block onClick={() => void signIn({ state: { returnTo: '/' } })}>
          Continue
        </Button>
        <Button
          size="lg"
          block
          variant="secondary"
          onClick={() => void signUp({ state: { returnTo: '/' } })}
        >
          Create an account
        </Button>
      </div>
    </AuthLayout>
  );
}
