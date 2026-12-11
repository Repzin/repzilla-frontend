import { configureApiClient } from '@repzin/api';
import { setLoggerDevMode } from '@repzin/lib';
import { env } from '../env';

/** One-time setup that must run before the first render. */
export function bootstrap() {
  setLoggerDevMode(env.DEV);

  configureApiClient({
    origin: env.VITE_API_ORIGIN,
    getAccessToken: async () => null,
    refreshAccessToken: async () => null,
    onSessionExpired: () => {},
  });
}
