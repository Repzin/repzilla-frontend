import { Link } from 'react-router';
import { SearchX } from 'lucide-react';
import { Button, EmptyState } from '@repzin/ui';

export function NotFoundPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas p-6 text-ink">
      <EmptyState
        headingLevel="h1"
        icon={<SearchX />}
        title="Page not found"
        description="That address doesn't exist."
        action={
          <Button asChild variant="tonal">
            <Link to="/">Go home</Link>
          </Button>
        }
      />
    </main>
  );
}
