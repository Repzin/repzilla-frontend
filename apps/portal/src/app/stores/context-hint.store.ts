import { z } from 'zod';
import { createPersistedStore } from '@repzin/lib';

interface ContextHint {
  lastTenantCode?: string | undefined;
  lastGymCode?: string | undefined;
}

const code = z.string().regex(/^[a-z0-9-]{1,64}$/);

/** Only a hint for the home redirect. The current business always lives in the URL. */
export const useContextHintStore = createPersistedStore<
  ContextHint,
  { setTenant: (tenantCode: string) => void; setGym: (gymCode: string | undefined) => void }
>({
  app: 'portal',
  name: 'context-hint',
  version: 1,
  scope: 'user',
  resetOnSignOut: true,
  schema: z.object({ lastTenantCode: code, lastGymCode: code }).partial(),
  initial: {},
  partialize: (s) => ({ lastTenantCode: s.lastTenantCode, lastGymCode: s.lastGymCode }),
  actions: (set) => ({
    setTenant: (lastTenantCode) => set({ lastTenantCode }),
    setGym: (lastGymCode) => set({ lastGymCode }),
  }),
});
