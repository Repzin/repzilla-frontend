import { lazy, Suspense } from 'react';
import { useParams } from 'react-router';
import { FullScreenSpinner } from '@repzin/ui';

const BusinessStep = lazy(() => import('./business-step'));
const OwnerStep = lazy(() => import('./owner-step'));
const BranchStep = lazy(() => import('./branch-step'));
const FeeStep = lazy(() => import('./fee-step'));
const ReviewStep = lazy(() => import('./review-step'));

const BY_STEP = {
  business: BusinessStep,
  owner: OwnerStep,
  branch: BranchStep,
  fee: FeeStep,
  review: ReviewStep,
} as const;

export function StepRoute() {
  const { step } = useParams();
  const Step = BY_STEP[step as keyof typeof BY_STEP];
  if (!Step) return null;
  return (
    <Suspense fallback={<FullScreenSpinner />}>
      <Step key={step} />
    </Suspense>
  );
}
