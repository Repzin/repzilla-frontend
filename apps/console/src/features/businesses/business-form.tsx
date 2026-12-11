import { slugify } from '@repzin/lib';
import {
  Button,
  CodeField,
  MoneyField,
  PhoneField,
  RadioGroup,
  TextArea,
  TextField,
} from '@repzin/ui';
import type { useBusinessForm } from './business-form-schema';

/** The fields shared by create and edit. Edit has no owner email, branch code or Activate now. */
export function BusinessFormFields({
  mode,
  form,
}: {
  mode: 'create' | 'edit';
  form: ReturnType<typeof useBusinessForm>;
}) {
  const { register, setValue, watch, formState } = form;
  const e = formState.errors;
  const create = mode === 'create';
  const codeTouched = formState.dirtyFields.tenantCode;
  const gymCodeTouched = formState.dirtyFields.gymCode;
  const activate = watch('activateNow');
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Business</h2>
        <TextField
          label="Business name"
          {...register('tenantName', {
            onChange: (ev: { target: { value: string } }) => {
              if (create && !codeTouched) setValue('tenantCode', slugify(ev.target.value));
            },
          })}
          error={e.tenantName?.message}
        />
        <CodeField
          label="Business ID"
          {...register('tenantCode')}
          status={e.tenantCode ? 'invalid' : 'idle'}
          message={e.tenantCode?.message}
          hint={create ? "The owner's permanent ID." : undefined}
        />
        <PhoneField
          label="Business phone (optional)"
          {...register('contactPhone')}
          error={e.contactPhone?.message}
        />
        <TextField
          label="Business email (optional)"
          type="email"
          {...register('contactEmail')}
          error={e.contactEmail?.message}
        />
        <MoneyField
          label="Registration fee"
          {...register('registrationFeeAmount')}
          error={e.registrationFeeAmount?.message}
        />
      </section>
      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Owner and branch</h2>
        <TextField label="Owner name" {...register('ownerName')} error={e.ownerName?.message} />
        {create ? (
          <TextField
            label="Owner email"
            type="email"
            {...register('ownerEmail')}
            error={e.ownerEmail?.message}
          />
        ) : null}
        <PhoneField
          label="Owner mobile (optional)"
          {...register('ownerPhone')}
          error={e.ownerPhone?.message}
        />
        <TextField
          label="Branch name"
          {...register('gymName', {
            onChange: (ev: { target: { value: string } }) => {
              if (create && !gymCodeTouched) setValue('gymCode', slugify(ev.target.value));
            },
          })}
          error={e.gymName?.message}
        />
        {create ? (
          <CodeField
            label="Branch code"
            {...register('gymCode')}
            status={e.gymCode ? 'invalid' : 'idle'}
            message={e.gymCode?.message}
          />
        ) : null}
        <TextArea
          label="Branch address (optional)"
          maxLength={500}
          {...register('gymAddress')}
          error={e.gymAddress?.message}
        />
        <PhoneField
          label="Branch phone (optional)"
          {...register('gymPhone')}
          error={e.gymPhone?.message}
        />
      </section>
      {create ? (
        <RadioGroup
          legend="Activate now"
          value={activate}
          onValueChange={(v) => setValue('activateNow', v as 'now' | 'pending')}
          options={[
            {
              value: 'now',
              label: 'Activate now',
              description: 'The owner can start as soon as they accept the invite.',
            },
            { value: 'pending', label: 'Keep pending review' },
          ]}
        />
      ) : null}
    </div>
  );
}

export function FormActions({
  pending,
  label,
  onCancel,
}: {
  pending: boolean;
  label: string;
  onCancel: () => void;
}) {
  return (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button variant="tonal" disabled={pending} onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" loading={pending}>
        {label}
      </Button>
    </div>
  );
}
