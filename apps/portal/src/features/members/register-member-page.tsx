import { Link, useNavigate } from 'react-router';
import { Button, Card, EmptyState, PageHeader, Select } from '@repzin/ui';
import { useCurrentTenant } from '../../app/guards/tenant-context';
import { MemberForm } from './member-form';
import { useRegistrationBranch } from './use-registration-branch';

export function RegisterMemberPage() {
  const tenant = useCurrentTenant();
  const { eligible, selected, selectBranch, search, selectedSearch } = useRegistrationBranch();
  const navigate = useNavigate();
  const base = `/b/${tenant.tenantCode}/members`;
  const goBack = () => void navigate(base + (selectedSearch || search));

  if (tenant.tenantStatus !== 'active' || eligible.length === 0) {
    return (
      <EmptyState
        title="No active gym available"
        description="You need member registration access at an active gym."
      />
    );
  }

  const gymField = (
    <div className="sm:col-span-2">
      <Select
        label="Gym"
        value={selected?.gymId ?? ''}
        disabled={!tenant.isOwner}
        onChange={(event) => selectBranch(event.currentTarget.value || null, true)}
      >
        <option value="">Select a gym</option>
        {eligible.map((gym) => (
          <option key={gym.gymId} value={gym.gymId}>
            {gym.gymName}
          </option>
        ))}
      </Select>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Register member" />
      {selected ? (
        <>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <span>Check for an existing profile before creating a new member.</span>
            <Button asChild variant="tonal" size="sm">
              <Link to={base + (tenant.isOwner ? '' : selectedSearch)}>Search members</Link>
            </Button>
          </div>
          <MemberForm
            key={tenant.tenantId}
            tenantId={tenant.tenantId}
            gymId={selected.gymId}
            branchField={gymField}
            onCancel={goBack}
            onSaved={(member) =>
              void navigate(`${base}/${member.id}${selectedSearch}`, { replace: true })
            }
          />
        </>
      ) : (
        <Card className="max-w-2xl">
          {tenant.isOwner ? gymField : <p>Select your working gym in the branch selector above.</p>}
        </Card>
      )}
    </div>
  );
}
