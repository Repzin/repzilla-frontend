import { useParams } from 'react-router';
import { canInGym } from '@repzin/auth';
import { BranchPage } from '@repzin/business-admin/screens';
import { MemberJoinLink } from '../../features/members/member-join-link';
import { useCurrentTenant } from '../guards/tenant-context';

export function BranchRoute() {
  const { gymId = '' } = useParams();
  const tenant = useCurrentTenant();
  const gym = tenant.gyms.find((branch) => branch.gymId === gymId);

  return (
    <div className="flex flex-col gap-6">
      <BranchPage />
      {tenant.tenantStatus === 'active' &&
        gym?.gymStatus === 'active' &&
        canInGym(tenant, gymId, 'members.create') && (
          <MemberJoinLink tenantId={tenant.tenantId} gymId={gymId} />
        )}
    </div>
  );
}
