import type { StatusTone } from '@repzin/ui';

export const STATUS_TONE: Record<string, StatusTone> = {
  provisioning: 'pending',
  active: 'active',
  suspended: 'suspended',
  rejected: 'rejected',
};

export const STATUS_LABEL: Record<string, string> = {
  provisioning: 'Pending review',
  active: 'Active',
  suspended: 'Suspended',
  rejected: 'Rejected',
};

export const originLabel = (origin: string) =>
  origin === 'platform' ? 'By operator' : 'Self sign-up';

export const OWNER_NOT_READY_LINE: Record<string, string> = {
  invited: "Owner hasn't accepted yet",
  expired: "Owner's invitation expired",
};
