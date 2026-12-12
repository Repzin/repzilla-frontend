import { useState } from 'react';
import { useNavigate } from 'react-router';
import { applyServerErrors } from '@repzin/lib';
import { errorMessage, isApiError } from '@repzin/api';
import { Banner, PageHeader, toast } from '@repzin/ui';
import { useCreateTenant } from './api';
import { BusinessFormFields, FormActions } from './business-form';
import { EMPTY_BUSINESS, useBusinessForm } from './business-form-schema';
import { toCreateTenantBody, type BusinessFormValues } from './bodies';

export function CreateBusinessPage() {
  const navigate = useNavigate();
  const create = useCreateTenant();
  const form = useBusinessForm('create', EMPTY_BUSINESS);
  const [leftover, setLeftover] = useState<string[]>([]);
  const { setError } = form;

  const onSubmit = (values: BusinessFormValues) => {
    setLeftover([]);
    create.mutate(toCreateTenantBody(values), {
      onSuccess: (res) => {
        toast.success(
          res.sentByEmail
            ? 'Business created. Invitation sent to the owner.'
            : res.existingAccount
              ? 'Business created. They already have a Repzin account and will see the invitation when they sign in.'
              : 'Business created',
        );
        void navigate(`/businesses/${res.tenantId}`);
      },
      onError: (error) => {
        if (!isApiError(error)) return setLeftover([errorMessage(error)]);
        if (error.code === 'invitation.not_sent') {
          // The business WAS created. Never resubmit: it would hit tenant.code_taken.
          toast.warning("Business created, but the invitation email couldn't be sent.");
          void navigate(
            `/businesses?status=${values.activateNow === 'now' ? 'active' : 'provisioning'}`,
          );
        } else if (error.code === 'tenant.code_taken') {
          setError(
            'tenantCode',
            { type: 'server', message: 'That Business ID is taken. Try another.' },
            { shouldFocus: true },
          );
        } else if (error.code === 'gym.code_taken') {
          setError(
            'gymCode',
            { type: 'server', message: 'That branch code is taken. Try another.' },
            { shouldFocus: true },
          );
        } else {
          const left = applyServerErrors(
            setError as never,
            error.fieldErrors,
            error.formErrors,
            Object.keys(values),
          );
          setLeftover(left.length > 0 ? left : [errorMessage(error)]);
        }
      },
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="New business." />
      {leftover.length > 0 ? (
        <Banner tone="danger">
          {leftover.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </Banner>
      ) : null}
      <form
        className="flex flex-col gap-6"
        noValidate
        onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
      >
        <BusinessFormFields mode="create" form={form} />
        <FormActions
          pending={create.isPending}
          label="Create business"
          onCancel={() => void navigate('/businesses')}
        />
      </form>
    </div>
  );
}
