import { errorMessage, isApiError, useMe } from '@repzin/api';

/** Temporary Phase 1 probe (removed in Phase 3). */
export function ApiProbe() {
  const { data, error, isPending } = useMe();

  return (
    <main className="min-h-dvh bg-canvas p-8 text-ink">
      <div className="max-w-lg rounded-card border border-line bg-surface p-5 shadow-card">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          Repzin Portal. <span className="text-muted">Phase 1 Probe.</span>
        </h1>
        {isPending ? (
          <p className="mt-3 text-ink-2">Checking /api/v1/me…</p>
        ) : error ? (
          <div className="mt-3 space-y-2 rounded-control border border-line bg-surface-2 p-4">
            <p className="font-mono text-sm text-danger">
              {isApiError(error) ? `${error.status} · ${error.code}` : 'Unexpected error'}
            </p>
            <p className="text-ink">{errorMessage(error)}</p>
            {isApiError(error) && error.traceId ? (
              <p className="font-mono text-xs text-muted">Trace ID: {error.traceId}</p>
            ) : null}
          </div>
        ) : (
          <p className="mt-3 text-success">Signed in as {data?.email ?? data?.workosUserId}</p>
        )}
      </div>
    </main>
  );
}
