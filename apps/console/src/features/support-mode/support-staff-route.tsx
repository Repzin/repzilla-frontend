import { useParams } from 'react-router';
import { StaffMemberPage } from '@repzin/business-admin/screens';

export function SupportStaffRoute() {
  const { employeeId = '' } = useParams();
  return <StaffMemberPage employeeId={employeeId} />;
}
