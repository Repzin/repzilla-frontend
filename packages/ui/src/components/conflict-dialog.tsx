import { Button } from './button';
import { Modal } from './overlay';

export interface ConflictField {
  label: string;
  mine: string;
  theirs: string;
}

/**
 * Shown when a save hits a version conflict. Lists the fields whose saved value differs from
 * what the person is saving. It knows nothing about the API: the caller supplies the callbacks.
 */
export function ConflictDialog({
  open,
  onOpenChange,
  fields,
  onUseMine,
  onUseTheirs,
  pending = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fields: readonly ConflictField[];
  onUseMine: () => void;
  onUseTheirs: () => void;
  pending?: boolean | undefined;
}) {
  const differing = fields.filter((f) => f.mine !== f.theirs);
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="Someone else changed this"
      description="It was saved by someone else while you were editing. Choose which values to keep."
      dismissible={!pending}
    >
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col gap-3">
          {differing.map((f) => (
            <li key={f.label} className="rounded-control bg-surface-2 p-3 text-sm">
              <p className="font-semibold">{f.label}</p>
              <p className="text-muted">Yours: {f.mine || '—'}</p>
              <p>Saved: {f.theirs || '—'}</p>
            </li>
          ))}
          {differing.length === 0 ? (
            <li className="text-sm text-muted">
              The visible fields match; only the version changed.
            </li>
          ) : null}
        </ul>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" disabled={pending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="tonal" disabled={pending} onClick={onUseTheirs}>
            Use theirs
          </Button>
          <Button loading={pending} onClick={onUseMine}>
            Use mine
          </Button>
        </div>
      </div>
    </Modal>
  );
}
