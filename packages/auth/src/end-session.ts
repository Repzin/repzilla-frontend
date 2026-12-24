import type { QueryClient } from '@tanstack/react-query';
import { bindUserScopedStores, resetAllStores } from '@repzin/lib';
import type { AuthChannel } from './broadcast';

export type EndReason = 'user' | 'expired' | 'idle' | 'remote';

export interface SessionHandlers {
  app: 'portal' | 'console';
  queryClient: QueryClient;
  /** The SDK's signOut. */
  signOut: (options: { returnTo: string }) => void | Promise<void>;
  channel: AuthChannel;
}

let handlers: SessionHandlers | null = null;
let ended = false;

/** Lets `endSession` run outside React (for example from the API client). */
export function registerSessionHandlers(next: SessionHandlers): void {
  handlers = next;
}

/** Call when somebody is signed in, so the next sign-out can run. */
export function markSignedIn(): void {
  ended = false;
}

export const signedOutReasonKey = (app: 'portal' | 'console') => `repzin.${app}.signedOutReason`;

/** Idempotent: a second call does nothing until the next sign-in. */
export function endSession(reason: EndReason): void | Promise<void> {
  if (ended || !handlers) return;
  ended = true;
  const { app, queryClient, signOut, channel } = handlers;

  if (reason !== 'remote') channel.post({ type: 'signed-out' });
  queryClient.clear();
  resetAllStores();
  bindUserScopedStores(null);
  try {
    sessionStorage.setItem(signedOutReasonKey(app), reason);
  } catch {
    // Storage can be blocked; the banner is a nicety.
  }
  // Ends the WorkOS session for BOTH apps (D-08).
  return signOut({ returnTo: `${window.location.origin}/sign-in` });
}
