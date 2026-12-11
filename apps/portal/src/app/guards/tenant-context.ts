import { createContext, useContext } from 'react';
import type { MeTenant } from '@repzin/api';

export const TenantContext = createContext<MeTenant | null>(null);

/** The business in the URL, already resolved against /me. Never re-derive it. */
export function useCurrentTenant(): MeTenant {
  const tenant = useContext(TenantContext);
  if (!tenant) throw new Error('useCurrentTenant() outside RequireTenant');
  return tenant;
}
