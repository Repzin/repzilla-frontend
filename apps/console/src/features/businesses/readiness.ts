import type { PlatformTenantOwnerDto } from '@repzin/api';

export type Readiness = 'ready' | 'invited' | 'not-ready';

/**
 * Mirrors the backend's `OwnerReadiness.IsReady` (Repzilla, OwnerReadiness.cs): an owner is ready
 * when `active`, or `invited` with an invitation that has not expired. A `null` expiry is ready
 * (the existing-account case). The server still decides; this only drives the banner.
 * TODO(B-28): the detail DTO could carry `readyToActivate`, then delete this mirror.
 */
export function isReadyToActivate(
  owners: readonly Pick<PlatformTenantOwnerDto, 'status' | 'invitationExpiresAt'>[],
  now: Date = new Date(),
): Readiness {
  if (owners.some((o) => o.status === 'active')) return 'ready';
  const invited = owners.some(
    (o) =>
      o.status === 'invited' &&
      (o.invitationExpiresAt === null || new Date(o.invitationExpiresAt).getTime() > now.getTime()),
  );
  return invited ? 'invited' : 'not-ready';
}

/** Actions the state machine allows per status. */
export const ACTIONS_BY_STATUS: Record<
  string,
  readonly ('activate' | 'reject' | 'edit' | 'suspend' | 'restore')[]
> = {
  provisioning: ['activate', 'reject', 'edit'],
  active: ['suspend'],
  suspended: ['restore'],
  rejected: [],
};
export const actionsFor = (status: string) => ACTIONS_BY_STATUS[status] ?? [];
