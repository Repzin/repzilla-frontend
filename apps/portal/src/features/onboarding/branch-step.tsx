import { useState } from 'react';
import { slugify } from '@repzin/lib';
import { CodeField, PhoneField, TextArea, TextField } from '@repzin/ui';
import { useDraftStore } from './draft.store';
import { StepFrame } from './step-frame';
import { useStepForm } from './use-step-form';

export default function BranchStep() {
  const [edited, setEdited] = useState(() => useDraftStore.getState().gymCodeEditedByUser);
  const { form, onContinue, goBack } = useStepForm('branch', () => ({
    gymCodeEditedByUser: edited,
  }));
  const { register, setValue, formState } = form;
  const nameField = register('gymName', {
    onChange: (e: { target: { value: string } }) => {
      if (!edited) setValue('gymCode', slugify(e.target.value), { shouldValidate: false });
    },
  });
  const codeField = register('gymCode', {
    onChange: () => {
      setEdited(true);
    },
  });

  return (
    <StepFrame
      step="branch"
      title="Your first branch."
      description="Most businesses start with one location. You can add more later."
      onContinue={() => void onContinue()}
      onBack={goBack}
    >
      <TextField
        label="Branch name"
        placeholder="Kandy City"
        {...nameField}
        error={formState.errors.gymName?.message}
      />
      <CodeField
        label="Branch code"
        placeholder="kandy-city"
        {...codeField}
        status={formState.errors.gymCode ? 'invalid' : 'idle'}
        message={formState.errors.gymCode?.message}
        hint="Used inside your business. Letters, numbers and dashes."
      />
      <TextArea
        label="Address (optional)"
        placeholder="No. 42, Galle Road, Colombo 03"
        maxLength={500}
        {...register('gymAddress')}
        error={formState.errors.gymAddress?.message}
      />
      <PhoneField
        label="Branch phone (optional)"
        placeholder="77 000 0000"
        {...register('gymPhone')}
        error={formState.errors.gymPhone?.message}
      />
    </StepFrame>
  );
}
