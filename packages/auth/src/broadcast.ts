export type AuthMessage = { type: 'signed-out' } | { type: 'user-changed' };

export interface AuthChannel {
  post: (message: AuthMessage) => void;
  close: () => void;
}

/**
 * One BroadcastChannel per app. Messages never carry ids, emails or tokens.
 * Without BroadcastChannel (all target browsers have it) this does nothing.
 */
export function openAuthChannel(
  app: 'portal' | 'console',
  onMessage: (message: AuthMessage) => void,
): AuthChannel {
  if (typeof BroadcastChannel === 'undefined') return { post: () => {}, close: () => {} };
  const channel = new BroadcastChannel(`repzin-auth-${app}`);
  channel.onmessage = (event: MessageEvent<unknown>) => {
    const data = event.data as { type?: unknown } | null;
    if (data?.type === 'signed-out' || data?.type === 'user-changed') {
      onMessage({ type: data.type });
    }
  };
  return { post: (message) => channel.postMessage(message), close: () => channel.close() };
}
