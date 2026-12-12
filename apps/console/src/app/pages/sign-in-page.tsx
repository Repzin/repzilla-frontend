import { useState } from 'react';
import { Navigate } from 'react-router';
import { signedOutReasonKey, useAuth, useConsoleSession } from '@repzin/auth';
import { Banner, Button } from '@repzin/ui';
import { AuthLayout } from '../layouts/auth-layout';

const MESSAGES: Record<string, string> = {
  expired: 'Your session ended. Please sign in again.',
  idle: 'You were signed out after 30 minutes of inactivity.',
};

function takeSignedOutMessage(): string | null {
  try {
    const reason = sessionStorage.getItem(signedOutReasonKey('console'));
    sessionStorage.removeItem(signedOutReasonKey('console'));
    return reason ? (MESSAGES[reason] ?? null) : null;
  } catch {
    return null;
  }
}

const SIGNED_IN = new Set(['operator', 'unverified', 'invited', 'not-operator']);

export function SignInPage() {
  const { signIn } = useAuth();
  const session = useConsoleSession();
  const [message] = useState(takeSignedOutMessage);

  if (SIGNED_IN.has(session.kind)) return <Navigate to="/" replace />;

  return (
    <AuthLayout tagline="Repzin platform operations.">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[30px] leading-[1.1] font-extrabold tracking-[-0.028em]">
          Repzin Console.
        </h1>
        <p className="text-[15px] text-muted">Sign in with your operator account.</p>
      </div>
      {message ? <Banner tone="info">{message}</Banner> : null}
      <div className="flex flex-col gap-3">
        <Button size="lg" block onClick={() => void signIn({ state: { returnTo: '/' } })}>
          Continue
        </Button>
      </div>
    </AuthLayout>
  );
}
