import type { StatusTone } from '@repzin/ui';

const ENTITY: Record<string, string> = {
  tenant: 'Business',
  gym: 'Branch',
  reverse_relay: 'Reverse relay',
  terminal: 'Terminal',
  employee: 'Staff member',
  operator: 'Operator',
};

const GOOD = /^(activated|restored|created|accepted|enabled)$/;
const WAITING = /^(invited|invitation_resent|access_changed)$/;
const BAD = /^(rejected|revoked|disabled|deactivated|deleted|invitation_revoked)$/;

/**
 * "tenant.suspended" -> "Business suspended", coloured so a glance tells good news
 * (green), waiting on someone (amber), stopped (red), or an ordinary edit (grey).
 * Unknown actions still show, in plain words.
 */
export function describeAudit(action: string): { label: string; tone: StatusTone } {
  const [entity = '', ...rest] = action.split('.');
  const verb = rest.join('.');
  const noun = ENTITY[entity] ?? entity.charAt(0).toUpperCase() + entity.slice(1);
  const words = verb.replace(/_/g, ' ');
  const label = verb ? `${noun} ${words}` : noun;
  const tone: StatusTone = GOOD.test(verb)
    ? 'active'
    : verb === 'suspended'
      ? 'suspended' // the same blue as a suspended business's status badge
      : WAITING.test(verb)
        ? 'pending'
        : BAD.test(verb)
          ? 'rejected'
          : 'neutral';
  return { label, tone };
}
