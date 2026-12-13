import { useParams } from 'react-router';
import { StaffMemberPage } from '@repzin/business-admin/screens';
import { NotFoundPage } from './not-found-page';

export function StaffMemberRoute() {
  const { employeeId } = useParams();
  return employeeId ? <StaffMemberPage employeeId={employeeId} /> : <NotFoundPage />;
}
