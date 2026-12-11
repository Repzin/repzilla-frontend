import { ShieldOff } from 'lucide-react';
import { endSession } from '@repzin/auth';
import { Button, EmptyState } from '@repzin/ui';

/** Says nothing about what the console contains. */
export function NotOperatorPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas p-6 text-ink">
      <EmptyState
        icon={<ShieldOff />}
        title="No access"
        description="This account doesn't have access to this site."
        action={
          <Button variant="tonal" onClick={() => endSession('user')}>
            Sign out
          </Button>
        }
      />
    </main>
  );
}
