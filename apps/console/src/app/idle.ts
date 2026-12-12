import { endSession } from '@repzin/auth';
import { useIdleStore } from './stores/idle.store';

const WARN_BEFORE_MS = 2 * 60_000;
const BROADCAST_EVERY_MS = 30_000;
const TICK_MS = 1000;
const EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

/**
 * Signs the operator out after `minutes` without activity (D-11), 2 minutes after a warning.
 * Activity is shared across the console's tabs. Safe to start twice: it returns its own cleanup.
 */
export function startIdleWatch(minutes: number): () => void {
  const limit = minutes * 60_000;
  const store = useIdleStore;
  const channel =
    typeof BroadcastChannel === 'undefined'
      ? null
      : new BroadcastChannel('repzin-console-activity');
  let lastBroadcast = 0;

  store.getState().touch();

  const activity = () => {
    const now = Date.now();
    store.getState().touch(now);
    if (channel && now - lastBroadcast >= BROADCAST_EVERY_MS) {
      lastBroadcast = now;
      channel.postMessage({ type: 'activity' });
    }
  };
  const onVisibility = () => {
    if (document.visibilityState !== 'visible') return;
    // A sleeping laptop stalls the timer: if the limit already passed, sign out instead of resetting the clock.
    if (Date.now() - store.getState().lastActivityAt >= limit) {
      clearInterval(timer);
      endSession('idle');
      return;
    }
    activity();
  };

  if (channel) {
    channel.onmessage = () => store.getState().touch();
  }
  for (const name of EVENTS) window.addEventListener(name, activity, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);

  const timer = setInterval(() => {
    const idleFor = Date.now() - store.getState().lastActivityAt;
    if (idleFor >= limit) {
      clearInterval(timer);
      endSession('idle');
    } else if (idleFor >= Math.max(limit - WARN_BEFORE_MS, 0) && !store.getState().warningOpen) {
      store.getState().openWarning();
    }
  }, TICK_MS);

  return () => {
    clearInterval(timer);
    for (const name of EVENTS) window.removeEventListener(name, activity);
    document.removeEventListener('visibilitychange', onVisibility);
    channel?.close();
  };
}
