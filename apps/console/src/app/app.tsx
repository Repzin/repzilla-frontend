import { ThemeProbe } from '@repzin/ui';
import { env } from '../env';

/** Root component. Phase 3 replaces the probe with the router. */
export function App() {
  return <ThemeProbe app="Console" mode={env.MODE} />;
}
