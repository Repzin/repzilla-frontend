import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router';
import { useAuth, useConsoleSession } from '@repzin/auth';
import { ErrorState, FullScreenSpinner } from '@repzin/ui';
import { errorMessage } from '@repzin/api';

/** Anonymous visitors go straight to WorkOS and come back to where they were. */
export function RequireAuth() {
  const session = useConsoleSession();
  const { signIn } = useAuth();
  const location = useLocation();
  const anonymous = session.kind === 'anonymous';

  useEffect(() => {
    if (anonymous) void signIn({ state: { returnTo: location.pathname + location.search } });
  }, [anonymous, signIn, location.pathname, location.search]);

  if (session.kind === 'error') {
    return (
      <ErrorState
        title="Couldn't load your account"
        message={errorMessage(session.error)}
        onRetry={session.retry}
      />
    );
  }
  if (session.kind === 'loading' || anonymous) return <FullScreenSpinner />;
  return <Outlet />;
}
