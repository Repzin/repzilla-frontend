import { z } from 'zod';
import { createPersistedStore } from '@repzin/lib';

export type ThemePreference = 'dark' | 'light' | 'system';

interface ThemeState {
  preference: ThemePreference;
}

export const useThemeStore = createPersistedStore<
  ThemeState,
  { setPreference: (p: ThemePreference) => void }
>({
  app: 'shared',
  name: 'theme',
  version: 1,
  scope: 'device',
  resetOnSignOut: false,
  schema: z.object({ preference: z.enum(['dark', 'light', 'system']) }).partial(),
  initial: { preference: 'dark' },
  partialize: (s) => ({ preference: s.preference }),
  actions: (set) => ({
    setPreference: (preference) => set({ preference }),
  }),
});
