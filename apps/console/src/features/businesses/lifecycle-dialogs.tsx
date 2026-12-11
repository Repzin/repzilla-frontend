import { useState } from 'react';
import { isApiError, errorMessage, type PlatformTenantDetailDto } from '@repzin/api';
import { Banner, Button, Modal, TextArea, toast } from '@repzin/ui';
import { useLifecycle, type LifecycleAction } from './api';

const CONFLICTS = new Set(['resource.version_conflict', 'tenant.invalid_transition']);
const PAST: Record<LifecycleAction, string> = {
  activate: 'activated',
  reject: 'rejected',
  suspend: 'suspended',
  restore: 'restored',
};

/** One dialog per lifecycle action. Never optimistic: it waits for the server. */
export function LifecycleDialog({
  action,
  detail,
  open,
  onOpenChange,
  onConflict,
}: {
  action: LifecycleAction;
  detail: PlatformTenantDetailDto;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConflict: () => void;
}) {
  const mutation = useLifecycle(detail.id, action);
  // Kept in state so reopening after a conflict restores what was typed.
  const [reason, setReason] = useState('');
  const [inline, setInline] = useState<string | null>(null);
  const [reasonError, setReasonError] = useState<string | null>(null);
  const needsReason = action === 'reject' || action === 'suspend';

  const submit = () => {
    setInline(null);
    setReasonError(null);
    if (needsReason && reason.trim() === '') {
      setReasonError('Enter a reason.');
      return;
    }
    mutation.mutate(
      { expectedVersion: detail.version, ...(needsReason ? { reason: reason.trim() } : {}) },
      {
        onSuccess: () => {
          toast.success(`${detail.name} ${PAST[action]}`);
          setReason('');
          onOpenChange(false);
        },
        onError: (error) => {
          if (!isApiError(error)) return setInline(errorMessage(error));
          if (CONFLICTS.has(error.code)) {
            onOpenChange(false);
            onConflict();
          } else if (
            error.code === 'validation.reason' ||
            error.code === 'tenant.reason_required'
          ) {
            setReasonError(errorMessage(error));
          } else {
            // Includes tenant.owner_not_ready: the dialog stays open and the detail refetches.
            setInline(errorMessage(error));
          }
        },
      },
    );
  };

  if (!needsReason) {
    const activate = action === 'activate';
    return (
      <Modal
        open={open}
        onOpenChange={onOpenChange}
        title={`${activate ? 'Activate' : 'Restore'} ${detail.name}?`}
        description={activate ? 'The owner can start using Repzin right away.' : undefined}
        dismissible={!mutation.isPending}
      >
        <div className="flex flex-col gap-4">
          {inline ? <Banner tone="danger">{inline}</Banner> : null}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="tonal"
              disabled={mutation.isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              variant={activate ? 'accent' : 'primary'}
              loading={mutation.isPending}
              onClick={submit}
            >
              {activate ? 'Activate' : 'Restore'}
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  const reject = action === 'reject';
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={reject ? 'Reject application?' : `Suspend ${detail.name}?`}
      description={
        reject
          ? 'The owner sees this reason.'
          : "The business can't make changes while suspended. Members keep their data."
      }
      dismissible={!mutation.isPending}
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        {inline ? <Banner tone="danger">{inline}</Banner> : null}
        <TextArea
          label="Reason"
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          error={reasonError ?? undefined}
          hint={`${reason.length}/500`}
        />
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="tonal" disabled={mutation.isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={mutation.isPending}>
            {reject ? 'Reject application' : 'Suspend'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
