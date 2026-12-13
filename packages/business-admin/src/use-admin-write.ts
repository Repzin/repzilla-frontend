import { useQueryClient } from '@tanstack/react-query';
import { isApiError, qk } from '@repzin/api';
import { toast } from '@repzin/ui';
import { useBusinessAdmin } from './context';

const SUSPENDED_CODES = new Set([
  'tenant.suspended',
  'tenant.invalid_transition',
  'tenant.not_active',
]);

/** True when the server refused a write because the business is not active (e.g. just suspended). */
export const isSuspendedError = (error: unknown): boolean =>
  isApiError(error) && SUSPENDED_CODES.has(error.code);

/**
 * Behaviour every admin write shares:
 * - `withSupportRetry`: in support mode, `support.reason_required` opens the reason dialog and the
 *   same write is retried ONCE with the new reason. Any other failure, or a second one, is thrown.
 * - `saved`: the success toast, with "· reason recorded" in support mode.
 * - `refreshAfterSuspend`: re-read what tells the app the business is now read-only.
 */
export function useAdminWrite() {
  const { actor, tenantId, requestSupportReason } = useBusinessAdmin();
  const queryClient = useQueryClient();

  async function withSupportRetry<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (
        isApiError(error) &&
        error.code === 'support.reason_required' &&
        requestSupportReason &&
        (await requestSupportReason())
      ) {
        return write();
      }
      throw error;
    }
  }

  return {
    withSupportRetry,
    saved: (message: string) =>
      toast.success(actor === 'support' ? `${message} · reason recorded` : message),
    refreshAfterSuspend: () => {
      void queryClient.invalidateQueries({ queryKey: qk.me() });
      void queryClient.invalidateQueries({ queryKey: qk.tenant(tenantId), exact: true });
      void queryClient.invalidateQueries({ queryKey: qk.platformTenant(tenantId) });
    },
  };
}
