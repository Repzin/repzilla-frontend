import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { configureApiClient, createQueryClient } from '@repzin/api';
import { setLoggerDevMode } from '@repzin/lib';
import { ApiProbe } from './dev/api-probe';
import { env } from './env';
import './styles/app.css';

setLoggerDevMode(env.DEV);

configureApiClient({
  origin: env.VITE_API_ORIGIN,
  getAccessToken: async () => null,
  refreshAccessToken: async () => null,
  onSessionExpired: () => {},
});

const queryClient = createQueryClient();

const ReactQueryDevtools = env.DEV
  ? lazy(() =>
      import('@tanstack/react-query-devtools').then((m) => ({
        default: m.ReactQueryDevtools,
      })),
    )
  : () => null;

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('#root element is missing from index.html');

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ApiProbe />
      <Suspense fallback={null}>
        <ReactQueryDevtools />
      </Suspense>
    </QueryClientProvider>
  </StrictMode>,
);
