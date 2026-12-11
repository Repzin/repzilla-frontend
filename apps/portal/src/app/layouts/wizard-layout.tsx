import type { ReactNode } from 'react';
import { PinnedActionBar, Stepper, Wordmark } from '@repzin/ui';

export interface WizardLayoutProps {
  steps: readonly string[];
  current: number;
  onStepClick?: ((step: number) => void) | undefined;
  stepLabel?: ((current: number, total: number) => string) | undefined;
  /** Content for the pinned bar (Back / Continue). */
  actions: ReactNode;
  children: ReactNode;
}

/** Used by the onboarding wizard in Phase 4. */
export function WizardLayout({
  steps,
  current,
  onStepClick,
  stepLabel,
  actions,
  children,
}: WizardLayoutProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink md:flex-row">
      <aside className="flex flex-col gap-6 p-5 md:w-72 md:shrink-0 md:bg-surface md:p-8">
        <Wordmark />
        <Stepper steps={steps} current={current} onStepClick={onStepClick} stepLabel={stepLabel} />
      </aside>
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="mx-auto w-full max-w-xl flex-1 p-5 md:p-10">{children}</div>
        <PinnedActionBar>
          <div className="mx-auto flex w-full max-w-xl gap-3">{actions}</div>
        </PinnedActionBar>
      </main>
    </div>
  );
}
