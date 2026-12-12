import { useRouteError } from 'react-router';
import { ApiError, errorMessage, isApiError } from '@repzin/api';
import { logger } from '@repzin/lib';
import { ErrorState } from '@repzin/ui';

export function RouteErrorPage() {
  const error = useRouteError();
  logger.error('route.error', { kind: isApiError(error) ? error.kind : 'render' });
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas p-6 text-ink">
      <ErrorState
        title="Something went wrong"
        message={
          isApiError(error)
            ? errorMessage(error)
            : 'An unexpected error happened. Please try again.'
        }
        reference={error instanceof ApiError ? (error.traceId ?? undefined) : undefined}
        onRetry={() => window.location.reload()}
      />
    </main>
  );
}
