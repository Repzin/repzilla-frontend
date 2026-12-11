import { createStore } from '@repzin/lib';

/** Server messages that belong to no field. The review step shows them in a Banner. */
export const useSubmitIssuesStore = createStore(
  'submitIssues',
  { messages: [] as string[] },
  (set) => ({
    setMessages: (messages: string[]) => set({ messages }),
    clear: () => set({ messages: [] }),
  }),
);
