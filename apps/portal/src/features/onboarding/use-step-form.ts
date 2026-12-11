import { useEffect, useRef } from 'react';
import { useForm, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocation, useNavigate } from 'react-router';
import { applyServerErrors } from '@repzin/lib';
import { useDraftStore } from './draft.store';
import {
  STEP_FIELDS,
  STEP_SCHEMAS,
  STEPS,
  withDefaults,
  type FormStepKey,
  type FullValues,
} from './schemas';

export interface ServerErrorsState {
  serverErrors?: {
    fieldErrors: Record<string, readonly string[]>;
    formErrors: readonly string[];
  };
}

const SAVE_DEBOUNCE_MS = 300;

/**
 * A wizard step: React Hook Form with the step's schema, prefilled from the draft, saved to the
 * draft (debounced) as the person types, and ready to show errors the server sent for it.
 */
export function useStepForm(step: FormStepKey, flags: () => Record<string, boolean> = () => ({})) {
  const navigate = useNavigate();
  const location = useLocation();
  const saveStep = useDraftStore((s) => s.saveStep);
  const form = useForm<FullValues>({
    resolver: zodResolver(STEP_SCHEMAS[step]) as unknown as Resolver<FullValues>,
    defaultValues: withDefaults(useDraftStore.getState().values),
    mode: 'onTouched',
  });
  const { watch, setError } = form;
  const flagsRef = useRef(flags);
  useEffect(() => {
    flagsRef.current = flags;
  });

  // Autosave the draft shortly after the last change.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    // React Hook Form's watch() is known to be incompatible with the React Compiler; the subscription form is used for autosave.
    // oxlint-disable-next-line react/incompatible-library
    const subscription = watch((values) => {
      clearTimeout(timer);
      timer = setTimeout(
        () => saveStep(step, values as FullValues, flagsRef.current()),
        SAVE_DEBOUNCE_MS,
      );
    });
    return () => {
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, [watch, saveStep, step]);

  // Errors sent back from a failed submit arrive through router state (never the URL).
  const serverErrors = (location.state as ServerErrorsState | null)?.serverErrors;
  useEffect(() => {
    if (!serverErrors) return;
    applyServerErrors(
      setError as never,
      serverErrors.fieldErrors,
      serverErrors.formErrors,
      STEP_FIELDS[step],
    );
    void navigate(location.pathname, { replace: true, state: null });
  }, [serverErrors, setError, step, navigate, location.pathname]);

  const next = STEPS[STEPS.indexOf(step) + 1] ?? 'review';
  const previous = STEPS[STEPS.indexOf(step) - 1];

  const onContinue = form.handleSubmit((values) => {
    saveStep(step, values, flagsRef.current());
    void navigate(`/onboarding/${next}`);
  });

  return {
    form,
    onContinue,
    goBack: () => void navigate(previous ? `/onboarding/${previous}` : '/welcome'),
    isFirst: previous === undefined,
  };
}
