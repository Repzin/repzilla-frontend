import { createStore } from '@repzin/lib';

/**
 * Which business an operator is acting inside, and why. Memory only: a reload, a closed tab or a
 * sign-out ends support mode, and `createStore` resets it on sign-out.
 */
export const useSupportModeStore = createStore(
  'support-mode',
  { tenantId: null as string | null, reason: null as string | null },
  (set, get) => ({
    enter: (tenantId: string, reason: string) => set({ tenantId, reason }),
    changeReason: (reason: string) => {
      if (get().tenantId) set({ reason });
    },
    /** Safe to call twice (the Exit button and the layout's unmount both do). */
    exit: () => {
      if (get().tenantId !== null) set({ tenantId: null, reason: null });
    },
  }),
);

/**
 * Read by the API client on writes (`X-Support-Reason`). Null outside support mode, and null for any
 * business other than the one support mode was opened for.
 */
export const getSupportReason = (tenantId: string): string | null => {
  const { tenantId: active, reason } = useSupportModeStore.getState();
  return active === tenantId ? reason : null;
};
