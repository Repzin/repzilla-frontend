import { Navigate, Outlet } from 'react-router';
import { usePortalSession } from '@repzin/auth';

export function RequireVerified() {
  const session = usePortalSession();
  if (session.kind === 'unverified') return <Navigate to="/verify-email" replace />;
  return <Outlet />;
}
