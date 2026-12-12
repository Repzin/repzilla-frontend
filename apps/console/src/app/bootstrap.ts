import { installGlobalErrorHandlers, setLoggerDevMode } from '@repzin/lib';
import { env } from '../env';

/** One-time setup that must run before the first render. */
export function bootstrap() {
  setLoggerDevMode(env.DEV);
  installGlobalErrorHandlers();
}
