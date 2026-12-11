import { Suspense, lazy, useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { PORTAL_RETURN_TO, RepzinAuthProvider } from '@repzin/auth';
import { createQueryClient } from '@repzin/api';
import { FullScreenSpinner, MotionProvider, Toaster, startThemeSync } from '@repzin/ui';
import { env } from '../env';
import { createAppRouter } from './router';

const queryClient = createQueryClient();
const router = createAppRouter();

const ReactQueryDevtools = env.DEV
  ? lazy(() =>
      import('@tanstack/react-query-devtools').then((m) => ({ default: m.ReactQueryDevtools })),
    )
  : () => null;

export function AppProviders() {
  useEffect(() => startThemeSync(), []);
  return (
    <MotionProvider>
      <QueryClientProvider client={queryClient}>
        <RepzinAuthProvider
          app="portal"
          clientId={env.VITE_WORKOS_CLIENT_ID}
          apiHostname={env.VITE_WORKOS_API_HOSTNAME}
          devMode={env.DEV}
          apiOrigin={env.VITE_API_ORIGIN}
          queryClient={queryClient}
          returnToAllowList={PORTAL_RETURN_TO}
          onNavigate={(path) => void router.navigate(path, { replace: true })}
          loadingFallback={<FullScreenSpinner />}
        >
          <RouterProvider router={router} />
        </RepzinAuthProvider>
        <Toaster />
        <Suspense fallback={null}>
          <ReactQueryDevtools />
        </Suspense>
      </QueryClientProvider>
    </MotionProvider>
  );
}
