import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@workos-inc/authkit-react';
import { meQuery, platformMeQuery, type Me, type PlatformMe } from '@repzin/api';

export type PortalSession =
  | { kind: 'loading' }
  | { kind: 'anonymous' }
  | { kind: 'error'; error: unknown; retry: () => void }
  | { kind: 'unverified'; email: string | null }
  | { kind: 'member'; me: Me };

export type ConsoleSession =
  | { kind: 'loading' }
  | { kind: 'anonymous' }
  | { kind: 'error'; error: unknown; retry: () => void }
  | { kind: 'unverified'; email: string | null }
  | { kind: 'operator'; operator: { id: string; name: string } }
  | { kind: 'invited'; invitation: { operatorId: string; name: string; expiresAt: string | null } }
  | { kind: 'not-operator'; reason: 'none' | 'disabled' | 'revoked' };

interface Inputs<T> {
  authLoading: boolean;
  signedIn: boolean;
  data: T | undefined;
  error: unknown;
  pending: boolean;
  retry: () => void;
}

/** The server's email_verified (from the token the API saw) is the truth, not the SDK's. */
export function derivePortalSession(i: Inputs<Me>): PortalSession {
  if (i.authLoading) return { kind: 'loading' };
  if (!i.signedIn) return { kind: 'anonymous' };
  if (i.error && !i.data) return { kind: 'error', error: i.error, retry: i.retry };
  if (!i.data || i.pending) return { kind: 'loading' };
  if (!i.data.emailVerified) return { kind: 'unverified', email: i.data.email };
  return { kind: 'member', me: i.data };
}

export function deriveConsoleSession(i: Inputs<PlatformMe>): ConsoleSession {
  if (i.authLoading) return { kind: 'loading' };
  if (!i.signedIn) return { kind: 'anonymous' };
  if (i.error && !i.data) return { kind: 'error', error: i.error, retry: i.retry };
  if (!i.data || i.pending) return { kind: 'loading' };
  const me = i.data;
  if (!me.emailVerified) return { kind: 'unverified', email: me.email };
  if (me.operator?.status === 'active') {
    return { kind: 'operator', operator: { id: me.operator.id, name: me.operator.name } };
  }
  if (me.operator?.status === 'disabled' || me.operator?.status === 'revoked') {
    return { kind: 'not-operator', reason: me.operator.status };
  }
  if (me.pendingInvitation) return { kind: 'invited', invitation: me.pendingInvitation };
  return { kind: 'not-operator', reason: 'none' };
}

/** Where a signed-in member lands from `/`. */
export function portalHome(me: Me, hint: { tenantCode?: string | undefined }): string {
  const usable = me.tenants.filter(
    (t) =>
      (t.tenantStatus === 'active' || t.tenantStatus === 'suspended') &&
      t.employeeStatus === 'active',
  );
  if (usable.length > 0) {
    if (hint.tenantCode && usable.some((t) => t.tenantCode === hint.tenantCode)) {
      return `/b/${hint.tenantCode}`;
    }
    const only = usable.length === 1 ? usable[0] : undefined;
    return only ? `/b/${only.tenantCode}` : '/b';
  }
  if (me.application && me.pendingInvitations.length === 0) return '/onboarding/status';
  return '/welcome';
}

export function usePortalSession(): PortalSession {
  const auth = useAuth();
  const query = useQuery({ ...meQuery(), enabled: Boolean(auth.user) });
  return derivePortalSession({
    authLoading: auth.isLoading,
    signedIn: Boolean(auth.user),
    data: query.data,
    error: query.error,
    pending: query.isPending,
    retry: () => void query.refetch(),
  });
}

export function useConsoleSession(): ConsoleSession {
  const auth = useAuth();
  const query = useQuery({ ...platformMeQuery(), enabled: Boolean(auth.user) });
  return deriveConsoleSession({
    authLoading: auth.isLoading,
    signedIn: Boolean(auth.user),
    data: query.data,
    error: query.error,
    pending: query.isPending,
    retry: () => void query.refetch(),
  });
}
