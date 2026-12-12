import { Navigate, Outlet, useParams } from 'react-router';
import { useSupportModeStore } from '../../shared/support-mode/support-mode.store';

/**
 * Support routes are reachable only while the store says "acting inside THIS business". A reload,
 * a pasted link or a different business sends the operator back to the detail page, which opens
 * the reason dialog.
 */
export function RequireSupportMode() {
  const { tenantId = '' } = useParams();
  const active = useSupportModeStore((s) => s.tenantId === tenantId && s.reason !== null);
  if (!active) {
    return <Navigate to={`/businesses/${tenantId}`} replace state={{ openSupport: true }} />;
  }
  return <Outlet />;
}
