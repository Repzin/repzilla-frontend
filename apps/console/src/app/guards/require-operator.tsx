import { Navigate, Outlet } from 'react-router';
import { useConsoleSession } from '@repzin/auth';

export function RequireOperator() {
  const session = useConsoleSession();
  if (session.kind === 'invited') return <Navigate to="/accept-invite" replace />;
  if (session.kind === 'not-operator') return <Navigate to="/not-an-operator" replace />;
  if (session.kind !== 'operator') return null;
  return <Outlet />;
}
