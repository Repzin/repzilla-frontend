import { StatusBadge } from '@repzin/ui';
import { STATUS_LABEL, STATUS_TONE } from './status';

export function TenantStatusBadge({ status, size }: { status: string; size?: 'md' | 'lg' }) {
  return (
    <StatusBadge tone={STATUS_TONE[status] ?? 'neutral'} {...(size ? { size } : {})}>
      {STATUS_LABEL[status] ?? 'Unknown'}
    </StatusBadge>
  );
}
