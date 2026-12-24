import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useDebouncedValue } from '@repzin/lib';
import { useCurrentTenant } from '../../app/guards/tenant-context';
import { useMembers, useRegisterMember, useUpdateMember, type MemberDto } from '@repzin/api';
import { Button, Card } from '@repzin/ui';
import { MemberError } from './member-ui';
import { MemberContactFields, type MemberContact } from './member-contact-fields';
import { normalizedMobile } from './member-formatting';

export function MemberForm({
  tenantId,
  gymId,
  member,
  branchField,
  onSaved,
  onCancel,
}: {
  tenantId: string;
  gymId: string;
  member?: MemberDto;
  branchField?: ReactNode;
  onSaved: (member: MemberDto) => void;
  onCancel: () => void;
}) {
  const [contact, setContact] = useState<MemberContact>({
    name: member?.name ?? '',
    phoneNumber: member?.phoneNumber ?? '',
    emergencyPhoneNumber: member?.emergencyPhoneNumber ?? '',
  });
  const register = useRegisterMember(tenantId, gymId);
  const update = useUpdateMember(tenantId, gymId, member?.id ?? '');
  const normalized = normalizedMobile(contact.phoneNumber);
  const tenant = useCurrentTenant();
  const lookupPhone = useDebouncedValue(normalized, 250);
  const matches = useMembers(
    tenantId,
    {
      gymId: tenant.isOwner ? undefined : gymId,
      search: lookupPhone,
      page: 1,
    },
    !member && /^\+947\d{8}$/.test(lookupPhone) && lookupPhone === normalized,
  );
  const candidates =
    !member && lookupPhone === normalized && /^\+947\d{8}$/.test(lookupPhone)
      ? (matches.data?.items ?? [])
      : [];
  const busy = register.isPending || update.isPending;

  function submit(event: FormEvent) {
    event.preventDefault();
    const profile = {
      name: contact.name.trim(),
      phoneNumber: normalized,
    };
    if (member) {
      update.mutate(
        {
          ...profile,
          emergencyPhoneNumber: contact.emergencyPhoneNumber.trim() || null,
          expectedVersion: member.version,
        },
        { onSuccess: onSaved },
      );
    } else {
      register.mutate(
        {
          ...profile,
          emergencyPhoneNumber: contact.emergencyPhoneNumber.trim(),
        },
        { onSuccess: onSaved },
      );
    }
  }

  return (
    <Card className="max-w-2xl">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
          {branchField}
          <MemberContactFields value={contact} onChange={setContact} editing={!!member} />
        </fieldset>
        {candidates.length > 0 && (
          <div className="rounded-card border border-line p-4 text-sm">
            <p className="font-medium">Existing profiles with this mobile number</p>
            <p className="mt-1 text-muted">
              If the profile belongs to this person, open it before creating a new registration.
            </p>
            <ul className="mt-2 space-y-1">
              {candidates.slice(0, 5).map((candidate) => (
                <li key={candidate.id}>
                  <Link
                    className="underline underline-offset-2"
                    to={`/b/${tenant.tenantCode}/members/${candidate.id}${tenant.isOwner ? '' : `?branch=${gymId}`}`}
                  >
                    {candidate.name} · {candidate.memberNumber}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <MemberError error={register.error ?? update.error} />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={busy}>
            {member ? 'Save profile' : 'Submit for approval'}
          </Button>
          <Button type="button" variant="tonal" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
