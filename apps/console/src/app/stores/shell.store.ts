import { z } from 'zod';
import { createPersistedStore } from '@repzin/lib';

export const useShellStore = createPersistedStore<
  { sidebarCollapsed: boolean },
  { setSidebarCollapsed: (collapsed: boolean) => void }
>({
  app: 'console',
  name: 'shell',
  version: 1,
  scope: 'device',
  resetOnSignOut: false,
  schema: z.object({ sidebarCollapsed: z.boolean() }).partial(),
  initial: { sidebarCollapsed: false },
  partialize: (s) => ({ sidebarCollapsed: s.sidebarCollapsed }),
  actions: (set) => ({ setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }) }),
});
