import { Button, Dialog } from '@repzin/ui';
import { useIdleStore } from '../stores/idle.store';

/** Loaded only when the idle warning is due, so the dialog code stays out of the initial bundle. */
export default function IdleWarningDialog() {
  return (
    <Dialog
      open
      onOpenChange={() => useIdleStore.getState().touch()}
      title="You'll be signed out in 2 minutes"
      description="You've been inactive for a while. Stay signed in to keep working."
    >
      <Button onClick={() => useIdleStore.getState().touch()}>Stay signed in</Button>
    </Dialog>
  );
}
