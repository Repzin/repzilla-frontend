import { StatusBadge } from '@repzin/ui';
import { STATUS_LABEL, STATUS_TONE } from './status';

export function TenantStatusBadge({ status }: { status: string }) {
  return (
    <StatusBadge tone={STATUS_TONE[status] ?? 'neutral'}>
      {STATUS_LABEL[status] ?? 'Unknown'}
    </StatusBadge>
  );
}
