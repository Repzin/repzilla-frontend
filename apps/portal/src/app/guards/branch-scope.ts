import { useSearchParams } from 'react-router';
import { useCurrentTenant } from './tenant-context';

/** Resolves URL scope against /me branches. A selection never grants API authority. */
export function useBranchScope() {
  const tenant = useCurrentTenant();
  const [params, setParams] = useSearchParams();
  const branches =
    tenant.employeeStatus === 'active'
      ? tenant.gyms.filter(
          (g) =>
            (g.gymStatus === 'active' || g.gymStatus === 'inactive') &&
            (tenant.isOwner || g.role === 'manager' || g.role === 'receptionist'),
        )
      : [];
  const requested = params.get('branch');
  const branch = branches.find((g) => g.gymId === requested) ?? null;
  const search = branch ? `?${new URLSearchParams({ branch: branch.gymId })}` : '';

  const selectBranch = (gymId: string | null, replace = false) => {
    const next = new URLSearchParams(params);
    if (gymId && branches.some((g) => g.gymId === gymId)) next.set('branch', gymId);
    else next.delete('branch');
    setParams(next, { replace });
  };

  return { branches, branch, search, invalid: requested !== null && branch === null, selectBranch };
}
