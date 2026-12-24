import { useRouteError } from 'react-router';
import { ApiError, errorMessage, isApiError } from '@repzin/api';
import { logger } from '@repzin/lib';
import { Button, ErrorState } from '@repzin/ui';

export function RouteErrorPage() {
  const error = useRouteError();
  logger.error('route.error', { kind: isApiError(error) ? error.kind : 'render' });
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas p-6 text-ink">
      <div className="flex w-full max-w-lg flex-col items-center gap-4">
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
        <nav aria-label="Error recovery" className="flex flex-wrap justify-center gap-3">
          <Button
            type="button"
            variant="tonal"
            onClick={() => {
              if (window.history.length > 1) window.history.back();
              else window.location.assign('/');
            }}
          >
            Go back
          </Button>
          <Button asChild>
            <a href="/">Go to home</a>
          </Button>
        </nav>
      </div>
    </main>
  );
}
