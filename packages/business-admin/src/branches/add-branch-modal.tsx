import { Modal } from '@repzin/ui';
import { GymForm } from './gym-form';

/** Adding a branch is short, so it stays a popup (a sheet on phones). Editing has its own page. */
export function AddBranchModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      className="max-w-150"
      title="Add branch"
      description="Every business needs at least one branch."
    >
      {/* Mounted only while open, so the form starts empty each time. */}
      {open ? (
        <GymForm onCreated={() => onOpenChange(false)} onCancel={() => onOpenChange(false)} />
      ) : null}
    </Modal>
  );
}
