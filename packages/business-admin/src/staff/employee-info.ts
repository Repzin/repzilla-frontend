import { asEmployeeStatus, type EmployeeListItemDto } from '@repzin/api';
import type { StatusTone } from '@repzin/ui';
import { formatDate, asInstant } from '@repzin/lib';

export interface StatusInfo {
  tone: StatusTone;
  label: string;
  /** A second line under the badge, when the status needs explaining. */
  note?: string | undefined;
}

const date = (iso: string) => formatDate(asInstant(iso));

/**
 * `expired` is derived by the server (an invite that lapsed); never compute it from the expiry date.
 * 🔁 TODO(B-03): a null expiry on an invited person is ambiguous (waiting, or the email never went out).
 */
export function statusInfo(
  e: Pick<EmployeeListItemDto, 'status' | 'invitationExpiresAt'>,
): StatusInfo {
  switch (asEmployeeStatus(e.status)) {
    case 'active':
      return { tone: 'active', label: 'Active' };
    case 'invited':
      return {
        tone: 'pending',
        label: 'Invited',
        note: e.invitationExpiresAt
          ? `Invite expires ${date(e.invitationExpiresAt)}`
          : "Waiting for them to accept in the app, or the invite wasn't sent.",
      };
    case 'expired':
      return { tone: 'rejected', label: 'Expired', note: 'Invite expired' };
    case 'disabled':
      return { tone: 'suspended', label: 'Disabled' };
    case 'revoked':
      return { tone: 'neutral', label: 'Revoked' };
    default:
      return { tone: 'neutral', label: 'Unknown' };
  }
}

const ROLE_LABEL: Record<string, string> = { manager: 'Manager', receptionist: 'Receptionist' };

/** "Owner", or "Manager · Kandy City, Receptionist · Katugastota". */
export function roleSummary(e: Pick<EmployeeListItemDto, 'isOwner' | 'assignments'>): string {
  if (e.isOwner) return 'Owner';
  if (e.assignments.length === 0) return 'No branch access';
  return e.assignments.map((a) => `${ROLE_LABEL[a.role] ?? a.role} · ${a.gymName}`).join(', ');
}
