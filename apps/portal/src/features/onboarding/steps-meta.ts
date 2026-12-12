import type { StepKey } from './schemas';

export const STEP_LABELS = ['Business', 'About you', 'First branch', 'Registration fee'] as const;

export const stepNumber = (step: StepKey): number =>
  ({ business: 1, owner: 2, branch: 3, fee: 4, review: 5 })[step];
