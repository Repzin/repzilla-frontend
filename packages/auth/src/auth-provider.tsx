import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { QueryClient } from '@tanstack/react-query';
import { AuthKitProvider, useAuth } from '@workos-inc/authkit-react';
import { configureApiClient } from '@repzin/api';
import { bindUserScopedStores, resetAllStores } from '@repzin/lib';
import { openAuthChannel, type AuthChannel } from './broadcast';
import { endSession, markSignedIn, registerSessionHandlers } from './end-session';
import { safeReturnTo } from './return-to';

export interface RepzinAuthProviderProps {
  app: 'portal' | 'console';
  clientId: string;
  apiHostname?: string | undefined;
  devMode: boolean;
  apiOrigin: string;
  queryClient: QueryClient;
  returnToAllowList: readonly RegExp[];
  /** `router.navigate`, from the app. */
  onNavigate: (path: string) => void;
  /** Console only. */
  getSupportReason?: ((tenantId: string) => string | null) | undefined;
  /** Shown while the SDK loads. The app passes its full-screen spinner. */
  loadingFallback?: ReactNode;
  children: ReactNode;
}

const lastUserKey = (app: string) => `repzin.${app}.lastUserId`;

function readLastUser(app: string): string | null {
  try {
    return sessionStorage.getItem(lastUserKey(app));
  } catch {
    return null;
  }
}

function writeLastUser(app: string, id: string): void {
  try {
    sessionStorage.setItem(lastUserKey(app), id);
  } catch {
    // Storage can be blocked.
  }
}

export function RepzinAuthProvider(props: RepzinAuthProviderProps) {
  const { clientId, apiHostname, devMode, onNavigate, returnToAllowList, children } = props;
  return (
    <AuthKitProvider
      clientId={clientId}
      redirectUri={`${window.location.origin}/callback`}
      devMode={devMode}
      {...(apiHostname ? { apiHostname } : {})}
      onRedirectCallback={({ state }) => {
        // `state` is plain text in the URL: only ever a path, and only an allowed one.
        onNavigate(safeReturnTo(state?.returnTo, returnToAllowList));
      }}
      onRefreshFailure={() => endSession('expired')}
    >
      <AuthBridge {...props}>{children}</AuthBridge>
    </AuthKitProvider>
  );
}

function AuthBridge({
  app,
  apiOrigin,
  queryClient,
  getSupportReason,
  loadingFallback,
  children,
}: RepzinAuthProviderProps) {
  const auth = useAuth();
  const authRef = useRef(auth);
  const [configured, setConfigured] = useState(false);
  const channelRef = useRef<AuthChannel | null>(null);
  const userId = auth.user?.id ?? null;

  // Keep the latest SDK object, so the callbacks given to the API client never go stale.
  useLayoutEffect(() => {
    authRef.current = auth;
  });

  // Runs before any child effect starts a query. Safe to run twice (StrictMode).
  useLayoutEffect(() => {
    const channel = openAuthChannel(app, (message) => {
      if (message.type === 'signed-out') {
        endSession('remote');
      } else {
        queryClient.clear();
        resetAllStores();
        window.location.assign('/');
      }
    });
    channelRef.current = channel;
    registerSessionHandlers({
      app,
      queryClient,
      channel,
      signOut: (options) => authRef.current.signOut(options),
    });
    configureApiClient({
      origin: apiOrigin,
      getAccessToken: async () => {
        const current = authRef.current;
        if (!current.user) return null;
        return current.getAccessToken().catch(() => null);
      },
      refreshAccessToken: async () =>
        authRef.current.getAccessToken({ forceRefresh: true }).catch(() => null),
      onSessionExpired: () => endSession('expired'),
      ...(getSupportReason ? { getSupportReason } : {}),
    });
    // Flips before paint so children mount only after the API client is configured.
    // oxlint-disable-next-line react/set-state-in-effect
    setConfigured(true);
    return () => channel.close();
  }, [app, apiOrigin, queryClient, getSupportReason]);

  // A different person signed in: nothing of the previous one may survive.
  useLayoutEffect(() => {
    if (auth.isLoading) return;
    if (userId) {
      markSignedIn();
      const previous = readLastUser(app);
      if (previous && previous !== userId) {
        queryClient.clear();
        resetAllStores();
        channelRef.current?.post({ type: 'user-changed' });
      }
      writeLastUser(app, userId);
    }
    bindUserScopedStores(userId);
  }, [auth.isLoading, userId, app, queryClient]);

  if (auth.isLoading || !configured) return <>{loadingFallback}</>;
  return <>{children}</>;
}
