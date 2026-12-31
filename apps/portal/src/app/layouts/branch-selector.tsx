import { useEffect } from 'react';
import { Select } from '@repzin/ui';
import { useBranchScope } from '../guards/branch-scope';

/** All branches covers only this user's branches, including inactive history. */
export function BranchSelector() {
  const { branches, branch, invalid, selectBranch } = useBranchScope();

  useEffect(() => {
    if (invalid) selectBranch(null, true);
  }, [invalid, selectBranch]);

  return (
    <Select
      label="Branch view"
      hideLabel
      value={branch?.gymId ?? ''}
      disabled={branches.length === 0}
      onChange={(event) => selectBranch(event.currentTarget.value || null)}
    >
      <option value="">{branches.length === 0 ? 'No accessible branches' : 'All branches'}</option>
      {branches.map((gym) => (
        <option key={gym.gymId} value={gym.gymId}>
          {gym.gymName}
          {gym.gymStatus === 'inactive' ? ' (inactive)' : ''}
        </option>
      ))}
    </Select>
  );
}
