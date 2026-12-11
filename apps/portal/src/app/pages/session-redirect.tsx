import { Navigate } from 'react-router';
import { portalHome, usePortalSession } from '@repzin/auth';
import { useContextHintStore } from '../stores/context-hint.store';

/** `/`: send the person where `portalHome` says. */
export function SessionRedirect() {
  const session = usePortalSession();
  const tenantCode = useContextHintStore((s) => s.lastTenantCode);
  if (session.kind !== 'member') return null;
  return <Navigate to={portalHome(session.me, { tenantCode })} replace />;
}
