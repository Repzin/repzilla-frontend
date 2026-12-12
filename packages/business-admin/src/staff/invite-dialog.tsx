import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Resolver } from 'react-hook-form';
import { z } from 'zod';
import { applyServerErrors, email, lkLocalToE164, personName } from '@repzin/lib';
import {
  errorMessage,
  isApiError,
  useGyms,
  useInviteEmployee,
  type InviteEmployeeResponse,
} from '@repzin/api';
import { Banner, Button, Modal, PhoneField, Skeleton, TextField, toast } from '@repzin/ui';
import { accessIssue, toInviteBody, type AccessValues } from '../bodies';
import { useBusinessAdmin } from '../context';
import { isSuspendedError, useAdminWrite } from '../use-admin-write';
import { AccessEditor } from './access-editor';

interface InviteFields {
  name: string;
  email: string;
  phoneNumber: string;
}

const schema = z.object({
  name: personName,
  email,
  phoneNumber: z
    .string()
    .refine((v) => v.trim() === '' || lkLocalToE164(v) !== null, 'Enter a valid mobile number'),
});

function toastFor(response: InviteEmployeeResponse, address: string) {
  if (response.existingAccount) {
    toast.success(
      'They already have a Repzin account and will see the invitation when they sign in.',
    );
  } else if (response.sentByEmail) {
    toast.success(`Invitation sent to ${address}.`);
  } else {
    toast.success('Staff member added.');
  }
}

export function InviteDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      className="max-w-150"
      title="Invite staff"
      description="They get an email to join your business."
    >
      {open ? <InviteForm onDone={() => onOpenChange(false)} /> : null}
    </Modal>
  );
}

function InviteForm({ onDone }: { onDone: () => void }) {
  const { tenantId } = useBusinessAdmin();
  const gyms = useGyms(tenantId);
  const invite = useInviteEmployee(tenantId);
  const write = useAdminWrite();
  const form = useForm<InviteFields>({
    resolver: zodResolver(schema) as unknown as Resolver<InviteFields>,
    defaultValues: { name: '', email: '', phoneNumber: '' },
    mode: 'onTouched',
  });
  const {
    register,
    setError,
    formState: { errors },
  } = form;
  const [access, setAccess] = useState<AccessValues>({ isOwner: false, roles: {} });
  const [accessError, setAccessError] = useState<string | null>(null);
  const [leftover, setLeftover] = useState<string[]>([]);

  const submit = async (fields: InviteFields) => {
    const issue = accessIssue(access);
    setAccessError(issue);
    setLeftover([]);
    if (issue) return;
    const body = toInviteBody({ ...fields, ...access });
    try {
      const response = await write.withSupportRetry(() => invite.mutateAsync(body));
      toastFor(response, body.email);
      onDone();
    } catch (error) {
      if (!isApiError(error)) return setLeftover([errorMessage(error)]);
      if (error.code === 'invitation.not_sent') {
        // 503: the person WAS added, only the email failed. Never resubmit (it would 409).
        toast.warning("Added, but the invitation email couldn't be sent. Use Resend on their row.");
        return onDone();
      }
      if (error.code === 'employee.already_exists') {
        return setError(
          'email',
          {
            type: 'server',
            message: 'This person is already on your staff or has a pending invite.',
          },
          { shouldFocus: true },
        );
      }
      if (isSuspendedError(error)) {
        write.refreshAfterSuspend();
        return setLeftover(['This business is suspended. Changes are turned off.']);
      }
      const unplaced = applyServerErrors(
        setError,
        error.fieldErrors,
        error.formErrors,
        Object.keys(fields),
      );
      // Assignment rules (owner_assignments, assignments_required, duplicate_gym) are form-level.
      setAccessError(unplaced.join(' ') || null);
      // Nothing the server said could be shown anywhere: fall back to the generic message.
      if (unplaced.length === 0 && Object.keys(error.fieldErrors).length === 0) {
        setLeftover([errorMessage(error)]);
      }
    }
  };

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      // Field errors must not hide the role rule: show both on the same submit.
      onSubmit={(e) => void form.handleSubmit(submit, () => setAccessError(accessIssue(access)))(e)}
    >
      {leftover.length > 0 ? (
        <Banner tone="danger">
          {leftover.map((m) => (
            <p key={m}>{m}</p>
          ))}
        </Banner>
      ) : null}
      <TextField label="Name" error={errors.name?.message} {...register('name')} />
      <TextField
        label="Email"
        type="email"
        autoComplete="off"
        error={errors.email?.message}
        {...register('email')}
      />
      <PhoneField
        label="Mobile (optional)"
        placeholder="77 123 4567"
        error={errors.phoneNumber?.message}
        {...register('phoneNumber')}
      />
      {gyms.isPending ? (
        <Skeleton className="h-24" />
      ) : (
        <AccessEditor
          gyms={gyms.data ?? []}
          value={access}
          onChange={(next) => {
            setAccess(next);
            setAccessError(null);
          }}
          error={accessError}
        />
      )}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="tonal" disabled={invite.isPending} onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={invite.isPending}>
          Send invitation
        </Button>
      </div>
    </form>
  );
}
