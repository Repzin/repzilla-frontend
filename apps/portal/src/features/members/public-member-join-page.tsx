import { useState, type FormEvent } from 'react';
import { useParams } from 'react-router';
import { usePublicMemberJoinBranch, useSubmitMemberJoin } from '@repzin/api';
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  Select,
  Skeleton,
  TextField,
} from '@repzin/ui';
import { MemberContactFields, type MemberContact } from './member-contact-fields';
import { normalizedMobile } from './member-formatting';
import { MemberError } from './member-ui';

export function PublicMemberJoinPage() {
  const { code = '' } = useParams();
  const branch = usePublicMemberJoinBranch(code);

  return (
    <main className="min-h-dvh bg-canvas px-4 py-8 text-ink md:py-12">
      <div className="mx-auto flex max-w-2xl flex-col gap-5">
        {branch.isPending ? (
          <Skeleton className="h-64" />
        ) : branch.isError ? (
          <ErrorState
            title="Couldn’t open this registration"
            message="Check the link with the gym and try again."
            onRetry={() => branch.refetch()}
          />
        ) : (
          <>
            <PageHeader title="Join the gym" eyebrow={branch.data.tenantName} />
            <TextField label="Gym" value={branch.data.gymName} readOnly />
            <JoinApplication key={code} code={code} />
          </>
        )}
      </div>
    </main>
  );
}

function JoinApplication({ code }: { code: string }) {
  const [submissionId] = useState(() => crypto.randomUUID());
  const [contact, setContact] = useState<MemberContact>({
    name: '',
    phoneNumber: '',
    emergencyPhoneNumber: '',
  });
  const [website, setWebsite] = useState('');
  const [details, setDetails] = useState({
    dateOfBirth: '',
    gender: '',
    heightCm: '',
    weightKg: '',
  });
  const [step, setStep] = useState<'contact' | 'details'>('contact');
  const [mobileError, setMobileError] = useState('');
  const [submissionAction, setSubmissionAction] = useState<'submit' | 'skip'>('submit');
  const submit = useSubmitMemberJoin(code);

  function next(event: FormEvent) {
    event.preventDefault();
    if (!/^\+947\d{8}$/.test(normalizedMobile(contact.phoneNumber))) {
      setMobileError('Enter a Sri Lankan mobile number.');
      return;
    }
    setMobileError('');
    setStep('details');
  }

  function send(skip: boolean) {
    if (submit.isPending) return;
    setSubmissionAction(skip ? 'skip' : 'submit');
    submit.mutate({
      ...contact,
      name: contact.name.trim(),
      phoneNumber: normalizedMobile(contact.phoneNumber),
      emergencyPhoneNumber: contact.emergencyPhoneNumber.trim(),
      submissionId,
      website: website || null,
      dateOfBirth: skip ? null : details.dateOfBirth || null,
      gender: skip ? null : details.gender || null,
      heightCm: skip || !details.heightCm ? null : Number(details.heightCm),
      weightKg: skip || !details.weightKg ? null : Number(details.weightKg),
    });
  }

  if (submit.isSuccess) {
    return (
      <Card>
        <EmptyState
          title="Registration request sent"
          description="The gym will review your request. Check with the front desk for an update."
        />
      </Card>
    );
  }

  return (
    <Card>
      {step === 'contact' ? (
        <form onSubmit={next} className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Member information</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <MemberContactFields value={contact} onChange={setContact} />
          </div>
          <div hidden>
            <label htmlFor="join-website">Website</label>
            <input
              id="join-website"
              tabIndex={-1}
              autoComplete="off"
              maxLength={200}
              value={website}
              onChange={(event) => setWebsite(event.currentTarget.value)}
            />
          </div>
          {mobileError && (
            <p role="alert" className="text-sm text-danger">
              {mobileError}
            </p>
          )}
          <Button type="submit" className="self-start">
            Continue
          </Button>
        </form>
      ) : (
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            send(false);
          }}
        >
          <h2 className="text-lg font-semibold">Additional information</h2>
          <p className="text-sm text-muted">These details are optional.</p>
          <fieldset disabled={submit.isPending} className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Date of birth"
              type="date"
              min="1900-01-01"
              value={details.dateOfBirth}
              onChange={(event) =>
                setDetails({ ...details, dateOfBirth: event.currentTarget.value })
              }
            />
            <Select
              label="Gender"
              value={details.gender}
              onChange={(event) => setDetails({ ...details, gender: event.currentTarget.value })}
            >
              <option value="">Select an option</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </Select>
            <TextField
              label="Height (cm)"
              type="number"
              min="0.1"
              max="300"
              step="0.1"
              value={details.heightCm}
              onChange={(event) => setDetails({ ...details, heightCm: event.currentTarget.value })}
            />
            <TextField
              label="Weight (kg)"
              type="number"
              min="0.1"
              max="600"
              step="0.1"
              value={details.weightKg}
              onChange={(event) => setDetails({ ...details, weightKg: event.currentTarget.value })}
            />
          </fieldset>
          <MemberError error={submit.error} />
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              loading={submit.isPending && submissionAction === 'submit'}
              disabled={submit.isPending}
            >
              Submit request
            </Button>
            <Button
              type="button"
              variant="tonal"
              loading={submit.isPending && submissionAction === 'skip'}
              disabled={submit.isPending}
              onClick={() => send(true)}
            >
              Skip and submit
            </Button>
            <Button
              type="button"
              variant="tonal"
              disabled={submit.isPending}
              onClick={() => {
                submit.reset();
                setStep('contact');
              }}
            >
              Back
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
