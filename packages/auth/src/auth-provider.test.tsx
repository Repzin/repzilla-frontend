import { QueryClient } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { HttpResponse, http } from 'msw';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { call } from '@repzin/api';
import { createStore, registerStoreReset } from '@repzin/lib';
import { server } from '@repzin/test-utils';

const sdk = vi.hoisted(() => ({
  state: { isLoading: false, user: null as { id: string } | null },
  getAccessToken: vi.fn(async () => 'token-123'),
  signOut: vi.fn(),
  providerProps: null as Record<string, unknown> | null,
}));

vi.mock('@workos-inc/authkit-react', () => ({
  AuthKitProvider: (props: { children: ReactNode } & Record<string, unknown>) => {
    sdk.providerProps = props;
    return <>{props.children}</>;
  },
  useAuth: () => ({
    isLoading: sdk.state.isLoading,
    user: sdk.state.user,
    getAccessToken: sdk.getAccessToken,
    signOut: sdk.signOut,
  }),
}));

const { RepzinAuthProvider } = await import('./auth-provider');
const { endSession } = await import('./end-session');
const { PORTAL_RETURN_TO } = await import('./return-to');

function setup(children: ReactNode, queryClient = new QueryClient(), onNavigate = vi.fn()) {
  const view = render(
    <RepzinAuthProvider
      app="portal"
      clientId="client_test"
      devMode
      apiOrigin=""
      queryClient={queryClient}
      returnToAllowList={PORTAL_RETURN_TO}
      onNavigate={onNavigate}
      loadingFallback={<p>loading</p>}
    >
      {children}
    </RepzinAuthProvider>,
  );
  return { ...view, queryClient, onNavigate };
}

describe('RepzinAuthProvider', () => {
  beforeEach(() => {
    sdk.state = { isLoading: false, user: { id: 'user_a' } };
    sdk.getAccessToken.mockClear();
    sdk.signOut.mockClear();
    sessionStorage.clear();
  });

  it('does not render children until the SDK has loaded', () => {
    sdk.state = { isLoading: true, user: null };
    const view = setup(<p>app</p>);
    expect(screen.getByText('loading')).toBeInTheDocument();
    expect(screen.queryByText('app')).toBeNull();
    sdk.state = { isLoading: false, user: { id: 'user_a' } };
    view.rerender(
      <RepzinAuthProvider
        app="portal"
        clientId="client_test"
        devMode
        apiOrigin=""
        queryClient={view.queryClient}
        returnToAllowList={PORTAL_RETURN_TO}
        onNavigate={view.onNavigate}
      >
        <p>app</p>
      </RepzinAuthProvider>,
    );
    expect(screen.getByText('app')).toBeInTheDocument();
  });

  it('sends the bearer token on API calls made by a child', async () => {
    let auth: string | null = null;
    server.use(
      http.get('*/api/v1/me', ({ request }) => {
        auth = request.headers.get('authorization');
        return HttpResponse.json({});
      }),
    );
    function Child() {
      return <button onClick={() => void call('get', '/api/v1/me').catch(() => {})}>go</button>;
    }
    setup(<Child />);
    screen.getByRole('button', { name: 'go' }).click();
    await waitFor(() => expect(auth).toBe('Bearer token-123'));
  });

  it('clears the cache and resets stores when a different user signs in', () => {
    const store = createStore('probe', { n: 0 }, (set) => ({
      bump: () => set((s) => ({ n: s.n + 1 })),
    }));
    registerStoreReset(store);
    store.getState().bump();
    sessionStorage.setItem('repzin.portal.lastUserId', 'user_b');
    const queryClient = new QueryClient();
    queryClient.setQueryData(['me'], { x: 1 });
    sdk.state = { isLoading: false, user: { id: 'user_a' } };
    setup(<p>app</p>, queryClient);
    expect(queryClient.getQueryData(['me'])).toBeUndefined();
    expect(store.getState().n).toBe(0);
    expect(sessionStorage.getItem('repzin.portal.lastUserId')).toBe('user_a');
  });

  it('keeps the cache for the same user', () => {
    sessionStorage.setItem('repzin.portal.lastUserId', 'user_a');
    const queryClient = new QueryClient();
    queryClient.setQueryData(['me'], { x: 1 });
    setup(<p>app</p>, queryClient);
    expect(queryClient.getQueryData(['me'])).toEqual({ x: 1 });
  });

  it('endSession signs out through the SDK with returnTo /sign-in', () => {
    setup(<p>app</p>);
    endSession('user');
    expect(sdk.signOut).toHaveBeenCalledWith({ returnTo: `${window.location.origin}/sign-in` });
  });

  it('sends the redirect callback through safeReturnTo', () => {
    const { onNavigate } = setup(<p>app</p>);
    const props = sdk.providerProps as { onRedirectCallback: (p: unknown) => void };
    props.onRedirectCallback({ state: { returnTo: '//evil.example.com' } });
    props.onRedirectCallback({ state: { returnTo: '/b/kandy/settings' } });
    props.onRedirectCallback({ state: null });
    expect(onNavigate.mock.calls.map((c) => c[0])).toEqual(['/', '/b/kandy/settings', '/']);
  });

  it('configures the SDK with devMode and the callback URI', () => {
    setup(<p>app</p>);
    expect(sdk.providerProps).toMatchObject({
      clientId: 'client_test',
      devMode: true,
      redirectUri: `${window.location.origin}/callback`,
    });
  });
});
