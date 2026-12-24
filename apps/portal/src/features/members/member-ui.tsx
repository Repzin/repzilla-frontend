import { StatusBadge } from '@repzin/ui';
import { registrationLabels } from './member-formatting';

export function RegistrationBadge({ status }: { status: string }) {
  const tone = status === 'approved' ? 'active' : status === 'pending' ? 'pending' : 'neutral';
  return <StatusBadge tone={tone}>{registrationLabels[status] ?? status}</StatusBadge>;
}

export { FormError as MemberError } from '../../shared/form-error';
