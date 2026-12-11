import { Card, PageHeader, ThemeToggle } from '@repzin/ui';
import { env } from '../env';

/** Placeholder root. Phase 3 replaces it with the router and shell. */
export function App() {
  return (
    <main className="min-h-dvh bg-canvas p-8 text-ink">
      <div className="mx-auto flex max-w-md flex-col gap-4">
        <PageHeader title="Repzin Console." dim={`Mode: ${env.MODE}`} />
        <Card className="flex flex-col gap-3">
          <p className="text-ink-2">The console arrives in Phase 5.</p>
          <ThemeToggle />
        </Card>
      </div>
    </main>
  );
}
