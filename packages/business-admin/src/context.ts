import { createContext, useContext } from 'react';

export type AdminSection = 'settings' | 'branches' | 'staff';

export type BusinessAdminContextValue = {
  tenantId: string;
  /** 'owner' in the portal, 'support' in the console. Only changes copy, never rules. */
  actor: 'owner' | 'support';
  /** False when the business is suspended. Every write control is hidden. */
  canWrite: boolean;
  /** The signed-in employee id in the portal (to block self-edits); null in support mode. */
  selfEmployeeId: string | null;
  /** A link inside the current app, e.g. `path('branches')` or `path('staff/<id>')`. */
  path: (sub: AdminSection | `staff/${string}` | `branches/${string}`) => string;
  /**
   * Console support mode only: ask for a new support reason after the server rejected the
   * current one. Resolves true when the person confirmed, so the caller can retry once.
   */
  requestSupportReason?: (() => Promise<boolean>) | undefined;
};

export const BusinessAdminContext = createContext<BusinessAdminContextValue | null>(null);

export function useBusinessAdmin(): BusinessAdminContextValue {
  const value = useContext(BusinessAdminContext);
  if (!value) throw new Error('useBusinessAdmin() outside <BusinessAdminContext.Provider>');
  return value;
}
