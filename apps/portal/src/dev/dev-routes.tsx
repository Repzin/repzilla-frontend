import { lazy, type ReactNode } from 'react';

const Playground = lazy(() => import('./playground/playground'));

/** Dev-only routes until Phase 3 adds the router. Never imported in production builds. */
export default function DevRoutes({ fallback }: { fallback: ReactNode }) {
  return location.pathname.startsWith('/__playground') ? <Playground /> : fallback;
}
