import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '@repzin/api';
import { mockGet, server } from '@repzin/test-utils';

const sdk = vi.hoisted(() => ({
  user: null as { id: string; email: string } | null,
  signIn: vi.fn(),
}));

vi.mock('@workos-inc/authkit-react', () => ({
  AuthKitProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useAuth: () => ({
    isLoading: false,
    user: sdk.user,
    signIn: sdk.signIn,
    signUp: vi.fn(),
    signOut: vi.fn(),
    getAccessToken: vi.fn(async () => 'token'),
  }),
}));

const { CONSOLE_RETURN_TO, RepzinAuthProvider } = await import('@repzin/auth');
const { consoleRoutes } = await import('./router');

function renderAt(path: string) {
  const router = createMemoryRouter(consoleRoutes, { initialEntries: [path] });
  const queryClient = createQueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <RepzinAuthProvider
        app="console"
        clientId="client_test"
        devMode
        apiOrigin=""
        queryClient={queryClient}
        returnToAllowList={CONSOLE_RETURN_TO}
        onNavigate={(p) => void router.navigate(p, { replace: true })}
      >
        <RouterProvider router={router} />
      </RepzinAuthProvider>
    </QueryClientProvider>,
  );
  return router;
}

const platformMe = (o: object = {}) => ({
  workosUserId: 'user_1',
  email: 'op@example.com',
  emailVerified: true,
  operator: null,
  pendingInvitation: null,
  ...o,
});
const servePlatformMe = (body: object) => server.use(mockGet('/api/v1/platform/me', body));

describe('console routing', () => {
  beforeEach(() => {
    sdk.user = { id: 'user_1', email: 'op@example.com' };
    sdk.signIn.mockClear();
  });

  it('sends a non-operator from /businesses to /not-an-operator, with only Sign out', async () => {
    servePlatformMe(platformMe());
    const router = renderAt('/businesses');
    await waitFor(() => expect(router.state.location.pathname).toBe('/not-an-operator'));
    expect(await screen.findByRole('button', { name: 'Sign out' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('sends an invited operator to /accept-invite', async () => {
    servePlatformMe(
      platformMe({ pendingInvitation: { operatorId: 'o', name: 'Op', expiresAt: null } }),
    );
    const router = renderAt('/businesses');
    await waitFor(() => expect(router.state.location.pathname).toBe('/accept-invite'));
  });

  it('sends a disabled operator to /not-an-operator', async () => {
    servePlatformMe(platformMe({ operator: { id: 'o', name: 'Op', status: 'disabled' } }));
    const router = renderAt('/');
    await waitFor(() => expect(router.state.location.pathname).toBe('/not-an-operator'));
  });

  it('shows the console shell to an active operator', async () => {
    servePlatformMe(platformMe({ operator: { id: 'o', name: 'Nimal Op', status: 'active' } }));
    renderAt('/businesses');
    expect(await screen.findByText('Nimal Op')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Businesses' }).length).toBeGreaterThan(0);
  });

  it('sends an unverified operator to /verify-email', async () => {
    servePlatformMe(platformMe({ emailVerified: false }));
    const router = renderAt('/');
    await waitFor(() => expect(router.state.location.pathname).toBe('/verify-email'));
  });

  it('an anonymous visit signs in and returns to the same path', async () => {
    sdk.user = null;
    renderAt('/businesses');
    await waitFor(() =>
      expect(sdk.signIn).toHaveBeenCalledWith({ state: { returnTo: '/businesses' } }),
    );
  });
});
