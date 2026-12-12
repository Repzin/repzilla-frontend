import { useEffect } from 'react';
import { Navigate, Outlet, useNavigate, useParams } from 'react-router';
import { useMe } from '@repzin/api';
import { toast } from '@repzin/ui';
import { useDraftStore } from './draft.store';
import { STEPS, firstInvalidBefore, type StepKey } from './schemas';

/**
 * Wraps the wizard and status routes. An open application means no second one; and you can't
 * skip ahead by typing a URL.
 */
export function OnboardingGuard() {
  const { data: me } = useMe();
  const { step } = useParams();
  const navigate = useNavigate();
  const values = useDraftStore((s) => s.values);
  const submitted = useDraftStore((s) => s.submitted);
  const clear = useDraftStore((s) => s.clear);

  // Approved: the application is gone and a business is active. Only for people who just applied.
  const approved =
    step === undefined && !me?.application && submitted
      ? me?.tenants.find((t) => t.tenantStatus === 'active')
      : undefined;
  useEffect(() => {
    if (!approved) return;
    clear();
    toast.success("You're live! Welcome to Repzin.");
    void navigate(`/b/${approved.tenantCode}`, { replace: true });
  }, [approved, clear, navigate]);

  if (!me || approved) return null;
  const status = me.application?.status;

  if (step !== undefined) {
    if (status === 'provisioning') return <Navigate to="/onboarding/status" replace />;
    if (!STEPS.includes(step as StepKey)) return <Navigate to="/onboarding/business" replace />;
    const earlier = firstInvalidBefore(step as StepKey, values);
    if (earlier) return <Navigate to={`/onboarding/${earlier}`} replace />;
  } else if (!me.application) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
}
