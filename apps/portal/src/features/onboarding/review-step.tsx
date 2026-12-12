import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { ApiError, errorMessage, isApiError, qk, useMe } from '@repzin/api';
import { formatLkr, formatPhone, lkLocalToE164, parseMoneyInput } from '@repzin/lib';
import {
  Banner,
  Card,
  DescriptionDetail,
  DescriptionList,
  DescriptionTerm,
  toast,
} from '@repzin/ui';
import { useSubmitApplication } from './api';
import { useDraftStore } from './draft.store';
import {
  FIELD_STEP,
  FORM_STEPS,
  firstInvalidStep,
  toSubmitBody,
  withDefaults,
  type FormStepKey,
} from './schemas';
import { StepFrame } from './step-frame';
import { useSubmitIssuesStore } from './submit-issues.store';
import type { ServerErrorsState } from './use-step-form';

const dash = '—';
const phoneText = (local: string) => {
  const e164 = local.trim() ? lkLocalToE164(local) : null;
  return e164 ? formatPhone(e164) : dash;
};

export default function ReviewStep() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const values = useDraftStore((s) => s.values);
  const markSubmitted = useDraftStore((s) => s.markSubmitted);
  const issues = useSubmitIssuesStore((s) => s.messages);
  const submit = useSubmitApplication();
  const [blockedUntil, setBlockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const v = withDefaults(values);
  const invalidStep = firstInvalidStep(values);
  const blocked = blockedUntil > now;

  useEffect(() => {
    if (!blocked) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [blocked]);

  const goToStep = (step: FormStepKey, state?: ServerErrorsState) =>
    void navigate(`/onboarding/${step}`, state ? { state } : {});

  const handleError = (error: unknown) => {
    if (!isApiError(error)) {
      toast.error('Something went wrong. Your answers are saved. Try again.');
      return;
    }
    if (error.code === 'tenant.code_taken') {
      void queryClient.invalidateQueries({ queryKey: qk.codeAvailabilityAll() });
      goToStep('business', {
        serverErrors: {
          fieldErrors: { tenantCode: ['That Business ID is taken. Try another.'] },
          formErrors: [],
        },
      });
    } else if (error.code === 'gym.code_taken') {
      goToStep('branch', {
        serverErrors: {
          fieldErrors: { gymCode: ['That branch code is taken. Try another.'] },
          formErrors: [],
        },
      });
    } else if (error.code === 'onboarding.application_already_open') {
      void queryClient
        .invalidateQueries({ queryKey: qk.me() })
        .then(() => navigate('/onboarding/status', { replace: true }));
    } else if (error.code === 'rate_limit.exceeded') {
      const seconds = error.retryAfterSeconds ?? 0;
      setBlockedUntil(Date.now() + (seconds > 0 ? seconds : 60) * 1000);
      setNow(Date.now());
      useSubmitIssuesStore.getState().setMessages([]);
    } else if (
      error.status === 400 &&
      Object.keys(error.fieldErrors).length + error.formErrors.length > 0
    ) {
      const known = Object.keys(error.fieldErrors).filter((k) => k in FIELD_STEP);
      const firstStep = FORM_STEPS.find((step) => known.some((k) => FIELD_STEP[k] === step));
      const leftover = [
        ...error.formErrors,
        ...Object.entries(error.fieldErrors)
          .filter(([k]) => !(k in FIELD_STEP))
          .flatMap(([, messages]) => messages),
      ];
      useSubmitIssuesStore.getState().setMessages(leftover);
      if (firstStep) {
        const onStep = Object.fromEntries(
          Object.entries(error.fieldErrors).filter(([k]) => FIELD_STEP[k] === firstStep),
        );
        goToStep(firstStep, { serverErrors: { fieldErrors: onStep, formErrors: [] } });
      }
    } else {
      toast.error(errorMessage(error), {
        reference: error instanceof ApiError ? (error.traceId ?? undefined) : undefined,
      });
    }
  };

  const onSubmit = () => {
    if (invalidStep || blocked || submit.isPending) return;
    useSubmitIssuesStore.getState().clear();
    submit.mutate(toSubmitBody(values, me), {
      onSuccess: () => {
        markSubmitted(values, new Date().toISOString());
        void navigate('/onboarding/status', { replace: true });
      },
      onError: handleError,
    });
  };

  const minutes = Math.max(1, Math.ceil((blockedUntil - now) / 60_000));
  const fee = parseMoneyInput(v.registrationFeeAmount);

  const rows: Array<{ step: FormStepKey; title: string; items: Array<[string, string]> }> = [
    {
      step: 'business',
      title: 'Business',
      items: [
        ['Name', v.tenantName || dash],
        ['Business ID', v.tenantCode || dash],
        ['Phone', phoneText(v.contactPhone)],
        ['Email', v.contactEmail || dash],
      ],
    },
    {
      step: 'owner',
      title: 'About you',
      items: [
        ['Name', v.ownerName || dash],
        ['Mobile', phoneText(v.ownerPhone)],
        ['Email', me?.email ?? dash],
      ],
    },
    {
      step: 'branch',
      title: 'First branch',
      items: [
        ['Name', v.gymName || dash],
        ['Code', v.gymCode || dash],
        ['Address', v.gymAddress || dash],
        ['Phone', phoneText(v.gymPhone)],
      ],
    },
    {
      step: 'fee',
      title: 'Registration fee',
      items: [['Amount', fee === null ? dash : formatLkr(fee)]],
    },
  ];

  return (
    <StepFrame
      step="review"
      title="Review and submit."
      description="Check everything. Our team reviews every application."
      onContinue={onSubmit}
      onBack={() => void navigate('/onboarding/fee')}
      continueLabel="Submit application"
      continueLoading={submit.isPending}
      continueDisabled={Boolean(invalidStep) || blocked}
    >
      {blocked ? (
        <Banner tone="warning" title="Too many attempts">
          Try again in {minutes} {minutes === 1 ? 'minute' : 'minutes'}. Your answers are saved.
        </Banner>
      ) : null}
      {issues.length > 0 ? (
        <Banner tone="danger" title="Please fix these">
          <ul className="list-disc pl-5">
            {issues.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </Banner>
      ) : null}
      {invalidStep ? (
        <Banner tone="info">
          Some answers are missing.{' '}
          <Link className="font-semibold underline" to={`/onboarding/${invalidStep}`}>
            Go to that step
          </Link>
        </Banner>
      ) : null}
      {rows.map((row) => (
        <Card key={row.step} className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">{row.title}</h2>
            <Link
              to={`/onboarding/${row.step}`}
              aria-label={`Edit ${row.title}`}
              className="text-sm font-semibold text-link underline-offset-2 hover:underline"
            >
              Edit
            </Link>
          </div>
          <DescriptionList>
            {row.items.map(([term, detail]) => (
              <div key={term} className="contents">
                <DescriptionTerm>{term}</DescriptionTerm>
                <DescriptionDetail className="break-words">{detail}</DescriptionDetail>
              </div>
            ))}
          </DescriptionList>
        </Card>
      ))}
    </StepFrame>
  );
}
