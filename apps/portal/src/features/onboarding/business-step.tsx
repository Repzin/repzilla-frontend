import { useState } from 'react';
import { slugify } from '@repzin/lib';
import { CodeField, PhoneField, TextField } from '@repzin/ui';
import { useCodeAvailability } from './api';
import { useDraftStore } from './draft.store';
import { StepFrame } from './step-frame';
import { useStepForm } from './use-step-form';

export default function BusinessStep() {
  const [edited, setEdited] = useState(() => useDraftStore.getState().codeEditedByUser);
  const { form, onContinue, goBack } = useStepForm('business', () => ({
    codeEditedByUser: edited,
  }));
  const { register, watch, setValue, formState } = form;
  const name = watch('tenantName');
  const code = watch('tenantCode');
  const availability = useCodeAvailability(code);
  const slugEmpty = name.trim() !== '' && slugify(name) === '' && !edited;

  const nameField = register('tenantName', {
    onChange: (e: { target: { value: string } }) => {
      if (!edited) setValue('tenantCode', slugify(e.target.value), { shouldValidate: false });
    },
  });
  const codeFieldProps = register('tenantCode', {
    onChange: () => {
      setEdited(true);
    },
  });

  return (
    <StepFrame
      step="business"
      title="Your business."
      description="Tell us what to call it. You can change the name later, but not the Business ID."
      onContinue={() => void onContinue()}
      onBack={goBack}
      continueDisabled={availability.blocking}
    >
      <TextField
        label="Business name"
        placeholder="Kandy Lift Club"
        autoComplete="organization"
        {...nameField}
        error={formState.errors.tenantName?.message}
      />
      <CodeField
        label="Business ID"
        placeholder="kandy-lift-club"
        {...codeFieldProps}
        status={formState.errors.tenantCode ? 'invalid' : availability.status}
        message={
          formState.errors.tenantCode?.message ??
          (slugEmpty
            ? 'Type an ID using a–z, 0–9 and dashes'
            : (availability.message ??
              "This is your business's permanent ID. You can't change it later."))
        }
        hint="This is your business's permanent ID. You can't change it later."
      />
      <PhoneField
        label="Business phone (optional)"
        placeholder="77 000 0000"
        {...register('contactPhone')}
        error={formState.errors.contactPhone?.message}
      />
      <TextField
        label="Business email (optional)"
        type="email"
        autoComplete="email"
        {...register('contactEmail')}
        error={formState.errors.contactEmail?.message}
      />
    </StepFrame>
  );
}
