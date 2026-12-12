import { reportError } from './logger';

const RELOAD_KEY = 'repzin.preload-reload';

/**
 * Sends uncaught errors and unhandled promise rejections to `reportError` (scrubbed), and recovers from
 * a lazy chunk that no longer exists after a deploy by reloading once. Returns a cleanup function.
 */
export function installGlobalErrorHandlers(target: Window = window): () => void {
  const onError = (event: ErrorEvent) =>
    reportError(event.error ?? event.message, { kind: 'window' });
  const onRejection = (event: PromiseRejectionEvent) =>
    reportError(event.reason, { kind: 'unhandled-rejection' });
  const onPreloadError = (event: Event) => {
    // Vite fires this when a dynamic import 404s (a new deploy replaced the old chunks).
    const store = target.sessionStorage;
    if (store.getItem(RELOAD_KEY)) return; // already reloaded once: let the route error page show
    store.setItem(RELOAD_KEY, '1');
    event.preventDefault();
    target.location.reload();
  };

  target.addEventListener('error', onError);
  target.addEventListener('unhandledrejection', onRejection);
  target.addEventListener('vite:preloadError', onPreloadError);
  // A page that loaded fine clears the flag, so the next deploy can recover again.
  const clear = setTimeout(() => target.sessionStorage.removeItem(RELOAD_KEY), 10_000);
  return () => {
    clearTimeout(clear);
    target.removeEventListener('error', onError);
    target.removeEventListener('unhandledrejection', onRejection);
    target.removeEventListener('vite:preloadError', onPreloadError);
  };
}
