import { createPersistedStore } from '@repzin/lib';
import { draftSchema, type DraftValues, type FormStepKey, STEP_FIELDS } from './schemas';

export interface SubmittedSnapshot {
  values: DraftValues;
  tenantName: string;
  submittedAt: string;
}

interface DraftState {
  values: DraftValues;
  codeEditedByUser: boolean;
  gymCodeEditedByUser: boolean;
  /** Kept after a successful submit (TODO(B-19): the API doesn't return the application). */
  submitted?: SubmittedSnapshot | undefined;
}

interface DraftActions {
  saveStep: (
    step: FormStepKey,
    values: DraftValues,
    flags?: { codeEditedByUser?: boolean; gymCodeEditedByUser?: boolean },
  ) => void;
  markSubmitted: (values: DraftValues, submittedAt: string) => void;
  restoreFromSubmitted: () => void;
  clear: () => void;
}

const INITIAL: DraftState = { values: {}, codeEditedByUser: false, gymCodeEditedByUser: false };

/** Only what the user typed. No tokens, no server data beyond the name and date they entered. */
export const useDraftStore = createPersistedStore<DraftState, DraftActions>({
  app: 'portal',
  name: 'onboardingDraft',
  version: 1,
  scope: 'user',
  resetOnSignOut: true,
  schema: draftSchema,
  initial: INITIAL,
  partialize: (s) => ({
    values: s.values,
    codeEditedByUser: s.codeEditedByUser,
    gymCodeEditedByUser: s.gymCodeEditedByUser,
    submitted: s.submitted,
  }),
  actions: (set) => ({
    saveStep: (step, values, flags = {}) =>
      set((s) => {
        const picked: DraftValues = {};
        for (const key of STEP_FIELDS[step]) {
          const value = (values as Record<string, string | undefined>)[key];
          if (value !== undefined) (picked as Record<string, string>)[key] = value;
        }
        return { values: { ...s.values, ...picked }, ...flags };
      }),
    markSubmitted: (values, submittedAt) =>
      set({
        submitted: { values, tenantName: values.tenantName?.trim() ?? '', submittedAt },
        values: {},
        codeEditedByUser: false,
        gymCodeEditedByUser: false,
      }),
    restoreFromSubmitted: () =>
      set((s) =>
        s.submitted ? { values: { ...s.submitted.values }, codeEditedByUser: true } : {},
      ),
    clear: () => set({ ...INITIAL, submitted: undefined }),
  }),
});
