import { Navigate, Outlet } from 'react-router';
import { useConsoleSession } from '@repzin/auth';

export function RequireVerified() {
  const session = useConsoleSession();
  if (session.kind === 'unverified') return <Navigate to="/verify-email" replace />;
  return <Outlet />;
}
