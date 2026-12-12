import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { applyServerErrors, slugify } from '@repzin/lib';
import {
  errorMessage,
  gymsQuery,
  isApiError,
  useCreateGym,
  useSetGymStatus,
  useUpdateGym,
  type GymDto,
} from '@repzin/api';
import {
  Banner,
  Button,
  CodeField,
  ConfirmDialog,
  ConflictDialog,
  Modal,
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

/** Add a branch (no `gym`) or edit one. The modal is a sheet on phones. */
export function GymModal({
  open,
  onOpenChange,
  gym,
  activeCount,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  gym?: GymDto | undefined;
  /** Active branches in the business, for the "keep one active" guard. */
  activeCount: number;
}) {
  const editing = gym !== undefined;
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? 'Edit branch' : 'Add branch'}
      description={editing ? gym.gymName : 'Every business needs at least one branch.'}
    >
      {/* Mounted only while open, so the form starts from the latest data each time. */}
      {open ? (
        <GymForm gym={gym} activeCount={activeCount} onDone={() => onOpenChange(false)} />
      ) : null}
    </Modal>
  );
}

function GymForm({
  gym,
  activeCount,
  onDone,
}: {
  gym: GymDto | undefined;
  activeCount: number;
  onDone: () => void;
}) {
  const { tenantId, path, canWrite } = useBusinessAdmin();
  const queryClient = useQueryClient();
  const write = useAdminWrite();
  const create = useCreateGym(tenantId);
  const patch = useUpdateGym(tenantId, gym?.id ?? '');
  const setStatus = useSetGymStatus(tenantId, gym?.id ?? '');
  const form = useGymForm(gym ? 'edit' : 'create', gym ? gymToForm(gym) : EMPTY_GYM);
  const {
    register,
    setValue,
    setError,
    reset,
    formState: { errors },
  } = form;
  const [codeEdited, setCodeEdited] = useState(false);
  const [leftover, setLeftover] = useState<string[]>([]);
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);
  const [conflict, setConflict] = useState<{ mine: GymFormValues; latest: GymDto } | null>(null);

  const pending = create.isPending || patch.isPending || setStatus.isPending;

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
      setError as never,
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
      }
      onDone();
    } catch (error) {
      fail(error, values);
    }
  };

  const changeStatus = async (action: 'activate' | 'deactivate') => {
    if (!gym) return;
    setLeftover([]);
    try {
      await write.withSupportRetry(() =>
        setStatus.mutateAsync({ action, expectedVersion: gym.version }),
      );
      write.saved(action === 'activate' ? 'Branch activated' : 'Branch deactivated');
      setConfirmDeactivate(false);
      onDone();
    } catch (error) {
      setConfirmDeactivate(false);
      fail(error, gymToForm(gym));
    }
  };

  const nameReg = register('gymName');
  const lastActive = gym?.status === 'active' && activeCount <= 1;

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
        error={errors.address?.message}
        {...register('address')}
      />
      <PhoneField
        label="Branch phone (optional)"
        placeholder="77 123 4567"
        hint="Printed on member receipts"
        error={errors.phoneNumber?.message}
        {...register('phoneNumber')}
      />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row">
          {gym && canWrite ? (
            gym.status === 'active' ? (
              <Button
                variant="dangerTonal"
                disabled={lastActive || pending}
                onClick={() => setConfirmDeactivate(true)}
              >
                Deactivate
              </Button>
            ) : (
              <Button
                variant="tonal"
                loading={setStatus.isPending}
                onClick={() => void changeStatus('activate')}
              >
                Activate
              </Button>
            )
          ) : null}
          {gym ? (
            <Button variant="ghost" asChild>
              <Link to={`${path('staff')}?gymId=${gym.id}`}>Staff at this branch</Link>
            </Button>
          ) : null}
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="tonal" disabled={pending} onClick={onDone}>
            Cancel
          </Button>
          {canWrite ? (
            <Button type="submit" loading={create.isPending || patch.isPending}>
              {gym ? 'Save changes' : 'Add branch'}
            </Button>
          ) : null}
        </div>
      </div>
      {lastActive ? (
        <p className="text-sm text-muted">A business needs at least one active branch.</p>
      ) : null}

      <ConfirmDialog
        open={confirmDeactivate}
        onOpenChange={setConfirmDeactivate}
        title={`Deactivate ${gym?.gymName ?? 'this branch'}?`}
        description="New registrations, sales and check-ins at this branch stop. History stays."
        confirmLabel="Deactivate"
        tone="danger"
        pending={setStatus.isPending}
        onConfirm={() => void changeStatus('deactivate')}
      />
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
