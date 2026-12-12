import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useBlocker } from 'react-router';
import { applyServerErrors, e164ToLkLocal, lkLocalToE164, parseMoneyInput } from '@repzin/lib';
import {
  errorMessage,
  isApiError,
  tenantProfileQuery,
  useTenantProfile,
  useUpdateTenant,
  type TenantProfileDto,
} from '@repzin/api';
import {
  Banner,
  Button,
  ConfirmDialog,
  ConflictDialog,
  ErrorState,
  MoneyField,
  PageHeader,
  PhoneField,
  Skeleton,
  TextField,
} from '@repzin/ui';
import { profileToForm, toTenantPatchBody, type SettingsFormValues } from '../bodies';
import { useBusinessAdmin } from '../context';
import { isSuspendedError, useAdminWrite } from '../use-admin-write';
import { useSettingsForm } from './schema';

const LABELS: Array<[keyof SettingsFormValues, string]> = [
  ['name', 'Business name'],
  ['contactEmail', 'Contact email'],
  ['contactPhone', 'Contact phone'],
  ['registrationFeeAmount', 'Registration fee'],
];

/** The same value written two ways ("1500" / "1500.00", "077…" / "77…") must not look like a conflict. */
function normalize(v: SettingsFormValues): SettingsFormValues {
  const fee = parseMoneyInput(v.registrationFeeAmount);
  const phone = lkLocalToE164(v.contactPhone);
  return {
    name: v.name.trim(),
    contactEmail: v.contactEmail.trim(),
    contactPhone: phone ? e164ToLkLocal(phone) : v.contactPhone.trim(),
    registrationFeeAmount: fee === null ? v.registrationFeeAmount.trim() : fee.toFixed(2),
  };
}

export function SettingsPage() {
  const { tenantId } = useBusinessAdmin();
  const query = useTenantProfile(tenantId);
  if (query.isError) {
    return (
      <ErrorState
        title="Couldn't load settings"
        message="Try again in a moment."
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (!query.data) return <Skeleton className="h-64" />;
  return <SettingsForm profile={query.data} />;
}

function SettingsForm({ profile }: { profile: TenantProfileDto }) {
  const { tenantId, canWrite } = useBusinessAdmin();
  const queryClient = useQueryClient();
  const update = useUpdateTenant(tenantId);
  const write = useAdminWrite();
  const form = useSettingsForm(profileToForm(profile));
  const {
    register,
    reset,
    setError,
    formState: { errors, isDirty },
  } = form;
  const [leftover, setLeftover] = useState<string[]>([]);
  const [suspended, setSuspended] = useState(false);
  const [conflict, setConflict] = useState<{
    mine: SettingsFormValues;
    latest: TenantProfileDto;
  } | null>(null);

  // Leaving with unsaved edits asks first. Saving clears the dirty flag, so it never blocks itself.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname,
  );

  const readOnly = !canWrite || suspended;

  const save = async (values: SettingsFormValues, version: number) => {
    setLeftover([]);
    try {
      const saved = await write.withSupportRetry(() =>
        update.mutateAsync(toTenantPatchBody(values, version)),
      );
      reset(profileToForm(saved));
      write.saved('Settings saved');
    } catch (error) {
      if (!isApiError(error)) return setLeftover([errorMessage(error)]);
      if (error.code === 'resource.version_conflict') return openConflict(values);
      if (isSuspendedError(error)) {
        setSuspended(true);
        return write.refreshAfterSuspend();
      }
      const unplaced = applyServerErrors(
        setError as never,
        error.fieldErrors,
        error.formErrors,
        Object.keys(values),
      );
      setLeftover(
        unplaced.concat(error.fieldErrors || error.formErrors.length ? [] : [errorMessage(error)]),
      );
    }
  };

  const openConflict = async (mine: SettingsFormValues) => {
    try {
      const latest = await queryClient.fetchQuery({
        ...tenantProfileQuery(tenantId),
        staleTime: 0,
      });
      setConflict({ mine, latest });
    } catch (error) {
      setLeftover([errorMessage(error)]);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Settings." dim={profile.name} />
      {readOnly ? (
        <Banner tone="warning">This business is suspended. Changes are turned off.</Banner>
      ) : null}
      {leftover.length > 0 ? (
        <Banner tone="danger">
          {leftover.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </Banner>
      ) : null}

      <form
        className="flex max-w-xl flex-col gap-5"
        noValidate
        onSubmit={(e) => void form.handleSubmit((values) => save(values, profile.version))(e)}
      >
        <TextField
          label="Business ID"
          value={profile.tenantCode}
          readOnly
          hint="Can't be changed"
          className="font-mono"
        />
        <TextField
          label="Business name"
          readOnly={readOnly}
          error={errors.name?.message}
          {...register('name')}
        />
        <TextField
          label="Contact email (optional)"
          type="email"
          readOnly={readOnly}
          error={errors.contactEmail?.message}
          {...register('contactEmail')}
        />
        <PhoneField
          label="Contact phone (optional)"
          placeholder="77 123 4567"
          readOnly={readOnly}
          error={errors.contactPhone?.message}
          {...register('contactPhone')}
        />
        <MoneyField
          label="Registration fee"
          readOnly={readOnly}
          hint="Applies to new members only. Existing members keep what they paid."
          error={errors.registrationFeeAmount?.message}
          {...register('registrationFeeAmount')}
        />
        {readOnly ? null : (
          <div className="flex gap-2">
            <Button type="submit" disabled={!isDirty} loading={update.isPending}>
              Save changes
            </Button>
          </div>
        )}
      </form>

      <ConflictDialog
        open={conflict !== null}
        onOpenChange={(open) => !open && setConflict(null)}
        pending={update.isPending}
        fields={LABELS.map(([key, label]) => ({
          label,
          mine: conflict ? normalize(conflict.mine)[key] : '',
          theirs: conflict ? normalize(profileToForm(conflict.latest))[key] : '',
        }))}
        onUseMine={() => {
          if (!conflict) return;
          const { mine, latest } = conflict;
          setConflict(null);
          void save(mine, latest.version);
        }}
        onUseTheirs={() => {
          if (conflict) reset(profileToForm(conflict.latest));
          setConflict(null);
        }}
      />

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => !open && blocker.state === 'blocked' && blocker.reset()}
        title="Discard changes?"
        description="You have unsaved changes on this page."
        confirmLabel="Discard"
        tone="danger"
        onConfirm={() => blocker.state === 'blocked' && blocker.proceed()}
      />
    </div>
  );
}
