import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { LogOut } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth, endSession } from '@repzin/auth';
import { errorMessage, isApiError, meQuery, useMe } from '@repzin/api';
import { asInstant, formatDate } from '@repzin/lib';
import {
  Banner,
  Button,
  Hero,
  IconButton,
  ListGroup,
  ListRow,
  PageHeader,
  toast,
} from '@repzin/ui';
import { useAcceptInvitation } from './api';
import { useDraftStore } from './draft.store';
import { firstInvalidStep } from './schemas';

export function WelcomePage() {
  const { user } = useAuth();
  const { data: me } = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const accept = useAcceptInvitation();
  const values = useDraftStore((s) => s.values);
  const [mismatch, setMismatch] = useState(false);
  const [now] = useState(() => Date.now());

  const invitations = me?.pendingInvitations ?? [];
  const hasDraft = Object.values(values).some((v) => (v ?? '') !== '');
  const resumeStep = firstInvalidStep(values) ?? 'review';
  const name = user?.firstName?.trim() || me?.email || '';

  const onAccept = (employeeId: string, tenantId: string, tenantName: string) => {
    accept.mutate(employeeId, {
      onSuccess: async () => {
        const fresh = await queryClient.fetchQuery({ ...meQuery(), staleTime: 0 });
        const tenant = fresh.tenants.find((t) => t.tenantId === tenantId);
        toast.success(`You've joined ${tenantName}`);
        void navigate(tenant ? `/b/${tenant.tenantCode}` : '/', { replace: true });
      },
      onError: (error) => {
        if (!isApiError(error)) {
          toast.error(errorMessage(error));
          return;
        }
        if (error.code === 'invitation.email_mismatch') setMismatch(true);
        else if (error.code === 'resource.not_found')
          toast.warning('This invitation is no longer available');
        else toast.error(errorMessage(error));
      },
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-8 p-5 md:p-10">
      <PageHeader
        title={`Welcome, ${name}.`}
        dim={me?.email ? `Signed in as ${me.email}` : undefined}
        actions={
          <IconButton label="Sign out" onClick={() => endSession('user')}>
            <LogOut />
          </IconButton>
        }
      />

      {mismatch ? (
        <Banner
          tone="warning"
          title="This invitation was sent to another email address"
          action={
            <Button size="sm" variant="tonal" onClick={() => endSession('user')}>
              Sign out
            </Button>
          }
        >
          Sign in with the address the invitation was sent to.
        </Banner>
      ) : null}

      {invitations.length > 0 ? (
        <section aria-labelledby="invites" className="flex flex-col gap-3">
          <h2 id="invites" className="text-lg font-semibold">
            Invitations
          </h2>
          <ListGroup>
            {invitations.map((inv) => {
              const expired = inv.expiresAt !== null && new Date(inv.expiresAt).getTime() < now;
              return (
                <ListRow
                  key={inv.employeeId}
                  title={inv.tenantName}
                  subtitle={
                    expired
                      ? 'Expired. Ask the business to invite you again.'
                      : `${inv.isOwner ? 'Invited you as an owner' : 'Invited you to join as staff'}${
                          inv.expiresAt ? ` · expires ${formatDate(asInstant(inv.expiresAt))}` : ''
                        }`
                  }
                  trailing={
                    expired ? null : (
                      <Button
                        size="sm"
                        loading={accept.isPending && accept.variables === inv.employeeId}
                        disabled={accept.isPending}
                        onClick={() => onAccept(inv.employeeId, inv.tenantId, inv.tenantName)}
                      >
                        Accept
                      </Button>
                    )
                  }
                />
              );
            })}
          </ListGroup>
        </section>
      ) : null}

      <section aria-labelledby="own" className="flex flex-col gap-3">
        <h2 id="own" className="text-lg font-semibold">
          Own a gym?
        </h2>
        <Hero
          label="Set up your business"
          cta={
            <Button size="lg" variant="accent" asChild>
              <Link to={hasDraft ? `/onboarding/${resumeStep}` : '/onboarding/business'}>
                {hasDraft ? 'Continue setup' : 'Start'}
              </Link>
            </Button>
          }
        >
          <p className="text-[15px]">
            4 short steps. Tell us about your business, your first branch and your registration fee,
            then our team reviews it.
          </p>
        </Hero>
      </section>
    </div>
  );
}
