import { Suspense, lazy } from 'react';
import { ApiProbe } from '../dev/api-probe';

// `import.meta.env.DEV` is replaced at build time, so production builds drop the dev routes.
const DevRoutes = import.meta.env.DEV ? lazy(() => import('../dev/dev-routes')) : null;

/** Root component. Phase 3 replaces this with the router. */
export function App() {
  if (!DevRoutes) return <ApiProbe />;
  return (
    <Suspense fallback={null}>
      <DevRoutes fallback={<ApiProbe />} />
    </Suspense>
  );
}
