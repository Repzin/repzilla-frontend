import type { ReactNode } from 'react';
import { Button } from '@repzin/ui';
import { WizardLayout } from '../../app/layouts/wizard-layout';
import { useNavigate } from 'react-router';
import { STEPS, type StepKey } from './schemas';
import { STEP_LABELS, stepNumber } from './steps-meta';

/** The wizard chrome around one step: stepper, content, Back / Continue. */
export function StepFrame({
  step,
  title,
  description,
  onContinue,
  onBack,
  continueDisabled = false,
  continueLabel = 'Continue',
  continueLoading = false,
  children,
}: {
  step: StepKey;
  title: string;
  description?: string | undefined;
  onContinue: () => void;
  onBack: () => void;
  continueDisabled?: boolean;
  continueLabel?: string;
  continueLoading?: boolean;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  return (
    <WizardLayout
      steps={STEP_LABELS}
      current={stepNumber(step)}
      onStepClick={(n) => void navigate(`/onboarding/${STEPS[n - 1]}`)}
      stepLabel={step === 'review' ? () => 'Review and submit' : undefined}
      actions={
        <>
          <Button variant="tonal" size="lg" onClick={onBack}>
            Back
          </Button>
          <Button
            size="lg"
            block
            loading={continueLoading}
            disabled={continueDisabled}
            onClick={onContinue}
          >
            {continueLabel}
          </Button>
        </>
      }
    >
      <form
        className="flex flex-col gap-6"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onContinue();
        }}
      >
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-[30px] leading-[1.1] font-extrabold tracking-[-0.028em]">
            {title}
          </h1>
          {description ? <p className="text-[15px] text-muted">{description}</p> : null}
        </div>
        {children}
      </form>
    </WizardLayout>
  );
}
