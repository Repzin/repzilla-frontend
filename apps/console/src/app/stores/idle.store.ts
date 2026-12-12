import { createStore } from '@repzin/lib';

export const useIdleStore = createStore(
  'idle',
  { lastActivityAt: Date.now(), warningOpen: false },
  (set) => ({
    touch: (at: number = Date.now()) => set({ lastActivityAt: at, warningOpen: false }),
    openWarning: () => set({ warningOpen: true }),
  }),
);
