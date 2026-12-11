import { Navigate } from 'react-router';
import { useConsoleSession } from '@repzin/auth';
import { EmptyState, PageHeader } from '@repzin/ui';

/** `/` for operators is the console home; everyone else is sent by RequireOperator. */
export function ConsoleHomePage() {
  const session = useConsoleSession();
  if (session.kind === 'invited') return <Navigate to="/accept-invite" replace />;
  if (session.kind === 'not-operator') return <Navigate to="/not-an-operator" replace />;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Console." dim="Overview" />
      <EmptyState
        title="More coming soon"
        description="Businesses and operators arrive in Phase 5."
      />
    </div>
  );
}
