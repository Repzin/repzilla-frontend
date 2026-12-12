import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { applyServerErrors, slugify } from '@repzin/lib';
import {
  errorMessage,
  gymsQuery,
  isApiError,
  useCreateGym,
  useUpdateGym,
  type GymDto,
} from '@repzin/api';
import {
  Banner,
  Button,
  CodeField,
  ConflictDialog,
  PhoneField,
  TextArea,
  TextField,
} from '@repzin/ui';
import {
  EMPTY_GYM,
  gymToForm,
  toGymCreateBody,
  toGymPatchBody,
  type GymFormValues,
} from '../bodies';
import { useBusinessAdmin } from '../context';
import { isSuspendedError, useAdminWrite } from '../use-admin-write';
import { useGymForm } from './schema';

const LABELS: Array<[keyof GymFormValues, string]> = [
  ['gymName', 'Branch name'],
  ['address', 'Address'],
  ['phoneNumber', 'Branch phone'],
];

/**
 * The branch details form: add a branch (no `gym`) or edit one. After adding, `onCreated` runs;
 * after editing, the person stays on the page. Mount it with `key={gym.version}` so it starts
 * from the latest data after every save.
 */
export function GymForm({
  gym,
  onCreated,
  onCancel,
}: {
  gym?: GymDto | undefined;
  onCreated?: () => void;
  /** Adding: closes the popup. Editing has no cancel; the page links back instead. */
  onCancel?: () => void;
}) {
  const { tenantId, path, canWrite } = useBusinessAdmin();
  const queryClient = useQueryClient();
  const write = useAdminWrite();
  const create = useCreateGym(tenantId);
  const patch = useUpdateGym(tenantId, gym?.id ?? '');
  const form = useGymForm(gym ? 'edit' : 'create', gym ? gymToForm(gym) : EMPTY_GYM);
  const {
    register,
    setValue,
    setError,
    reset,
    formState: { errors, isDirty },
  } = form;
  const [codeEdited, setCodeEdited] = useState(false);
  const [leftover, setLeftover] = useState<string[]>([]);
  const [conflict, setConflict] = useState<{ mine: GymFormValues; latest: GymDto } | null>(null);

  const pending = create.isPending || patch.isPending;

  const fail = (error: unknown, values: GymFormValues) => {
    if (!isApiError(error)) return setLeftover([errorMessage(error)]);
    if (error.code === 'gym.code_taken') {
      return setError(
        'gymCode',
        { type: 'server', message: 'That branch code is taken. Try another.' },
        { shouldFocus: true },
      );
    }
    if (error.code === 'resource.version_conflict') return void openConflict(values);
    if (isSuspendedError(error)) {
      write.refreshAfterSuspend();
      return setLeftover(['This business is suspended. Changes are turned off.']);
    }
    const unplaced = applyServerErrors(
      setError,
      error.fieldErrors,
      error.formErrors,
      Object.keys(values),
    );
    setLeftover(
      unplaced.concat(error.fieldErrors || error.formErrors.length ? [] : [errorMessage(error)]),
    );
  };

  const openConflict = async (mine: GymFormValues) => {
    if (!gym) return;
    try {
      const list = await queryClient.fetchQuery({ ...gymsQuery(tenantId), staleTime: 0 });
      const latest = list.find((g) => g.id === gym.id);
      if (latest) setConflict({ mine, latest });
      else setLeftover(['This branch no longer exists.']);
    } catch (error) {
      setLeftover([errorMessage(error)]);
    }
  };

  const submit = async (values: GymFormValues, version?: number) => {
    setLeftover([]);
    try {
      if (gym) {
        await write.withSupportRetry(() =>
          patch.mutateAsync(toGymPatchBody(values, version ?? gym.version)),
        );
        write.saved('Branch saved');
      } else {
        await write.withSupportRetry(() => create.mutateAsync(toGymCreateBody(values)));
        write.saved('Branch added');
        onCreated?.();
      }
    } catch (error) {
      fail(error, values);
    }
  };

  const nameReg = register('gymName');

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={(e) => void form.handleSubmit((values) => submit(values))(e)}
    >
      {leftover.length > 0 ? (
        <Banner tone="danger">
          {leftover.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </Banner>
      ) : null}
      <TextField
        label="Branch name"
        readOnly={!canWrite}
        error={errors.gymName?.message}
        {...nameReg}
        onChange={(e) => {
          void nameReg.onChange(e);
          if (!gym && !codeEdited) setValue('gymCode', slugify(e.currentTarget.value));
        }}
      />
      {gym ? (
        <TextField
          label="Branch code"
          value={gym.gymCode}
          readOnly
          hint="Can't be changed"
          className="font-mono"
        />
      ) : (
        <CodeField
          label="Branch code"
          status={errors.gymCode ? 'invalid' : 'idle'}
          message={errors.gymCode?.message}
          hint="Lowercase letters, numbers and hyphens. Can't be changed later."
          {...register('gymCode', { onChange: () => setCodeEdited(true) })}
        />
      )}
      <TextArea
        label="Address (optional)"
        maxLength={500}
        readOnly={!canWrite}
        error={errors.address?.message}
        {...register('address')}
      />
      <PhoneField
        label="Branch phone (optional)"
        placeholder="77 123 4567"
        hint="Printed on member receipts"
        readOnly={!canWrite}
        error={errors.phoneNumber?.message}
        {...register('phoneNumber')}
      />

      {canWrite ? (
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {gym ? (
            <Button variant="tonal" asChild>
              <Link to={path('branches')}>Back to branches</Link>
            </Button>
          ) : (
            <Button variant="tonal" disabled={pending} onClick={onCancel}>
              Cancel
            </Button>
          )}
          <Button type="submit" loading={pending} disabled={gym ? !isDirty && !pending : false}>
            {gym ? 'Save changes' : 'Add branch'}
          </Button>
        </div>
      ) : null}

      <ConflictDialog
        open={conflict !== null}
        onOpenChange={(next) => !next && setConflict(null)}
        pending={patch.isPending}
        fields={LABELS.map(([key, label]) => ({
          label,
          mine: conflict?.mine[key] ?? '',
          theirs: conflict ? gymToForm(conflict.latest)[key] : '',
        }))}
        onUseMine={() => {
          if (!conflict) return;
          const { mine, latest } = conflict;
          setConflict(null);
          void submit(mine, latest.version);
        }}
        onUseTheirs={() => {
          if (conflict) reset(gymToForm(conflict.latest));
          setConflict(null);
        }}
      />
    </form>
  );
}
