import { ChipGroup, MoneyField } from '@repzin/ui';
import { StepFrame } from './step-frame';
import { useStepForm } from './use-step-form';

const QUICK = [
  { value: '0', label: 'No fee' },
  { value: '1000', label: '1,000' },
  { value: '2500', label: '2,500' },
  { value: '5000', label: '5,000' },
] as const;

export default function FeeStep() {
  const { form, onContinue, goBack } = useStepForm('fee');
  const { register, watch, setValue, formState } = form;
  const amount = watch('registrationFeeAmount');
  return (
    <StepFrame
      step="fee"
      title="Registration fee."
      description="The one-time joining fee each new member pays. Set 0 if you don't charge one."
      onContinue={() => void onContinue()}
      onBack={goBack}
    >
      <MoneyField
        label="Registration fee"
        placeholder="0.00"
        className="text-2xl font-bold"
        {...register('registrationFeeAmount')}
        error={formState.errors.registrationFeeAmount?.message}
      />
      <ChipGroup
        label="Quick amounts"
        options={QUICK}
        value={
          QUICK.find((q) => q.value === amount)?.value ?? ('' as (typeof QUICK)[number]['value'])
        }
        onValueChange={(v) =>
          setValue('registrationFeeAmount', v, { shouldDirty: true, shouldValidate: true })
        }
      />
    </StepFrame>
  );
}
