import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '@repzin/api';
import { buildMe, buildMeTenant, mockGet, server } from '@repzin/test-utils';
import { useToastStore } from '@repzin/ui';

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

const { PORTAL_RETURN_TO, RepzinAuthProvider } = await import('@repzin/auth');
const { portalRoutes } = await import('./router');

function renderAt(path: string) {
  const router = createMemoryRouter(portalRoutes, { initialEntries: [path] });
  const queryClient = createQueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <RepzinAuthProvider
        app="portal"
        clientId="client_test"
        devMode
        apiOrigin=""
        queryClient={queryClient}
        returnToAllowList={PORTAL_RETURN_TO}
        onNavigate={(p) => void router.navigate(p, { replace: true })}
      >
        <RouterProvider router={router} />
      </RepzinAuthProvider>
    </QueryClientProvider>,
  );
  return router;
}

const me = (o: object = {}) =>
  buildMe({ emailVerified: true, tenants: [], pendingInvitations: [], application: null, ...o });
const tenant = (o: object = {}) => buildMeTenant({ isOwner: true, ...o });
const serveMe = (body: object) => server.use(mockGet('/api/v1/me', body));

describe('portal routing', () => {
  beforeEach(() => {
    sdk.user = { id: 'user_1', email: 'owner@example.com' };
    sdk.signIn.mockClear();
    useToastStore.getState().toasts.forEach((t) => useToastStore.getState().dismiss(t.id));
  });

  it.each([
    ['a new user', me(), '/welcome'],
    ['one business', me({ tenants: [tenant({ tenantCode: 'kandy' })] }), '/b/kandy'],
    [
      'two businesses',
      me({ tenants: [tenant({ tenantCode: 'a' }), tenant({ tenantCode: 'b', tenantId: '2' })] }),
      '/b',
    ],
    [
      'an open application',
      me({ application: { tenantId: 't', status: 'provisioning', statusReason: null } }),
      '/onboarding/status',
    ],
  ])('/ sends %s to the right place', async (_name, body, expected) => {
    serveMe(body);
    const router = renderAt('/');
    await waitFor(() => expect(router.state.location.pathname).toBe(expected));
  });

  it('sends an unverified user to /verify-email', async () => {
    serveMe(me({ emailVerified: false, email: 'owner@example.com' }));
    const router = renderAt('/');
    await waitFor(() => expect(router.state.location.pathname).toBe('/verify-email'));
    expect(await screen.findByRole('heading', { name: /check your inbox/i })).toBeInTheDocument();
  });

  it('/b/unknown-code goes to the picker with a toast', async () => {
    serveMe(
      me({
        tenants: [tenant({ tenantCode: 'kandy' }), tenant({ tenantCode: 'galle', tenantId: '2' })],
      }),
    );
    const router = renderAt('/b/unknown-code');
    await waitFor(() => expect(router.state.location.pathname).toBe('/b'));
    expect(useToastStore.getState().toasts.map((t) => t.message)).toContain(
      'You no longer have access to that business',
    );
  });

  it('shows the business home for a known code', async () => {
    serveMe(me({ tenants: [tenant({ tenantCode: 'kandy', tenantName: 'Kandy Lift Club' })] }));
    renderAt('/b/kandy');
    expect(await screen.findByText('Kandy Lift Club')).toBeInTheDocument();
  });

  it('shows the branch scope and preserves it in desktop and mobile navigation', async () => {
    serveMe(
      me({
        tenants: [
          tenant({
            tenantCode: 'kandy',
            gyms: [{ gymId: 'g', gymCode: 'hq', gymName: 'HQ', gymStatus: 'active', role: null }],
          }),
        ],
      }),
    );
    renderAt('/b/kandy?branch=g');
    expect(await screen.findByText('Viewing: HQ')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Branch view' })).toHaveValue('g');
    for (const link of screen.getAllByRole('link', { name: 'Branches' })) {
      expect(link).toHaveAttribute('href', '/b/kandy/branches?branch=g');
    }
  });

  it('shows the 403 screen to a manager on /staff', async () => {
    serveMe(
      me({
        tenants: [
          tenant({
            tenantCode: 'kandy',
            isOwner: false,
            permissions: ['members.read'],
            gyms: [
              { gymId: 'g', gymCode: 'hq', gymName: 'HQ', gymStatus: 'active', role: 'manager' },
            ],
          }),
        ],
      }),
    );
    renderAt('/b/kandy/staff');
    expect(await screen.findByText("You don't have access to this page")).toBeInTheDocument();
  });

  it('shows a read-only banner for a suspended business', async () => {
    serveMe(me({ tenants: [tenant({ tenantCode: 'kandy', tenantStatus: 'suspended' })] }));
    renderAt('/b/kandy');
    expect(await screen.findByText('This business is suspended')).toBeInTheDocument();
  });

  it('an anonymous visitor is sent to sign in and returns to the same path', async () => {
    sdk.user = null;
    renderAt('/b/x/settings');
    await waitFor(() =>
      expect(sdk.signIn).toHaveBeenCalledWith({ state: { returnTo: '/b/x/settings' } }),
    );
  });

  it('shows the not-found page for unknown paths', async () => {
    sdk.user = null;
    renderAt('/nope/nope');
    expect(await screen.findByText('Page not found')).toBeInTheDocument();
  });
});
