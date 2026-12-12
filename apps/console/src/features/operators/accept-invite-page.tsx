import { Navigate, useNavigate } from 'react-router';
import { endSession, useConsoleSession } from '@repzin/auth';
import { errorMessage, isApiError } from '@repzin/api';
import { asInstant, formatDate } from '@repzin/lib';
import { Banner, Button, FullScreenSpinner } from '@repzin/ui';
import { AuthLayout } from '../../app/layouts/auth-layout';
import { useAcceptOperatorInvitation } from './api';

export function AcceptInvitePage() {
  const session = useConsoleSession();
  const navigate = useNavigate();
  const accept = useAcceptOperatorInvitation();

  if (session.kind === 'loading') return <FullScreenSpinner />;
  if (session.kind !== 'invited') return <Navigate to="/" replace />;
  const { invitation } = session;

  const error = accept.error;
  const code = isApiError(error) ? error.code : null;

  return (
    <AuthLayout tagline="Welcome to the team.">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[30px] leading-[1.1] font-extrabold tracking-[-0.028em]">
          You've been invited to Repzin Console as {invitation.name}.
        </h1>
        {invitation.expiresAt ? (
          <p className="text-[15px] text-muted">
            Accept by {formatDate(asInstant(invitation.expiresAt))}.
          </p>
        ) : null}
      </div>
      {code === 'invitation.expired' ? (
        <Banner tone="danger">This invitation has expired. Ask for a new one.</Banner>
      ) : code === 'invitation.email_mismatch' ? (
        <Banner tone="warning">
          This invitation was sent to a different email address. Sign in with that account.
        </Banner>
      ) : error && code !== 'operator.already_exists' ? (
        <Banner tone="danger">{errorMessage(error)}</Banner>
      ) : null}
      <Button
        size="lg"
        block
        loading={accept.isPending}
        onClick={() =>
          accept.mutate(undefined, {
            onSuccess: () => void navigate('/', { replace: true }),
            onError: (e) => {
              // Already an operator: treat as success.
              if (isApiError(e) && e.code === 'operator.already_exists')
                void navigate('/', { replace: true });
            },
          })
        }
      >
        Accept invitation
      </Button>
      <Button size="lg" block variant="ghost" onClick={() => endSession('user')}>
        Sign out
      </Button>
    </AuthLayout>
  );
}
