import { Checkbox, SegmentedControl, type SegmentOption } from '@repzin/ui';
import type { GymDto } from '@repzin/api';
import type { AccessValues, RoleChoice } from '../bodies';

const OPTIONS: readonly SegmentOption<RoleChoice>[] = [
  { value: 'none', label: 'None' },
  { value: 'manager', label: 'Manager' },
  { value: 'receptionist', label: 'Receptionist' },
];

/**
 * The owner switch and one role row per branch. Owners work at every branch, so the rows are
 * hidden for them. Inactive branches are listed only when the person already has a role there.
 */
export function AccessEditor({
  gyms,
  value,
  onChange,
  disabled = false,
  error,
}: {
  gyms: readonly GymDto[];
  value: AccessValues;
  onChange: (next: AccessValues) => void;
  disabled?: boolean | undefined;
  error?: string | null | undefined;
}) {
  const rows = gyms.filter(
    (g) => g.status === 'active' || (value.roles[g.id] ?? 'none') !== 'none',
  );
  return (
    <div className="flex flex-col gap-4">
      <Checkbox
        label="Make them an owner"
        description="Owners can manage the business and work at every branch."
        checked={value.isOwner}
        disabled={disabled}
        onChange={(e) => onChange({ ...value, isOwner: e.currentTarget.checked })}
      />
      {value.isOwner ? (
        <p className="text-sm text-muted">Owners can access every branch.</p>
      ) : (
        <fieldset className="flex flex-col gap-3" disabled={disabled}>
          <legend className="mb-1 text-sm font-semibold">Branch roles</legend>
          {rows.map((g) => (
            <div key={g.id} className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">{g.gymName}</span>
              <SegmentedControl
                label={`Role at ${g.gymName}`}
                options={OPTIONS}
                value={value.roles[g.id] ?? 'none'}
                onValueChange={(role) =>
                  onChange({ ...value, roles: { ...value.roles, [g.id]: role } })
                }
              />
            </div>
          ))}
          {rows.length === 0 ? (
            <p className="text-sm text-muted">There are no active branches to assign.</p>
          ) : null}
        </fieldset>
      )}
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
