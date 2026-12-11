import type { RouteObject } from 'react-router';

/** Dev-only routes. The router includes them only when `import.meta.env.DEV` is true. */
export const devRoutes: RouteObject[] = [
  {
    path: '/__playground',
    lazy: () => import('./playground/playground').then((m) => ({ Component: m.default })),
  },
];
