import { useMe } from '@repzin/api';
import { PhoneField, TextField } from '@repzin/ui';
import { StepFrame } from './step-frame';
import { useStepForm } from './use-step-form';

export default function OwnerStep() {
  const { form, onContinue, goBack } = useStepForm('owner');
  const { data: me } = useMe();
  const { register, formState } = form;
  return (
    <StepFrame
      step="owner"
      title="About you."
      description="You'll be the owner of this business."
      onContinue={() => void onContinue()}
      onBack={goBack}
    >
      <TextField
        label="Your full name"
        autoComplete="name"
        {...register('ownerName')}
        error={formState.errors.ownerName?.message}
      />
      <PhoneField
        label="Mobile number"
        placeholder="77 123 4567"
        {...register('ownerPhone')}
        error={formState.errors.ownerPhone?.message}
      />
      <TextField
        label="Email"
        value={me?.email ?? ''}
        readOnly
        hint="From your sign-in. Can't be changed here."
      />
    </StepFrame>
  );
}
