import { createContext } from 'react';
import { canInGym } from '@repzin/auth';
import { useBranchScope } from '../../app/guards/branch-scope';
import { useCurrentTenant } from '../../app/guards/tenant-context';

export function useRegistrationBranch() {
  const tenant = useCurrentTenant();
  const { branches, branch, selectBranch, search } = useBranchScope();
  const eligible = branches.filter(
    (gym) => gym.gymStatus === 'active' && canInGym(tenant, gym.gymId, 'members.create'),
  );
  const selected =
    eligible.find((gym) => gym.gymId === branch?.gymId) ??
    (eligible.length === 1 ? eligible[0] : undefined);
  return {
    eligible,
    selected,
    selectBranch,
    search,
    selectedSearch: selected ? `?branch=${encodeURIComponent(selected.gymId)}` : '',
  };
}

export const PendingRequestsContext = createContext(0);
