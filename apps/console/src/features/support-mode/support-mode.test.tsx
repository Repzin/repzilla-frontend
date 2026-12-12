import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '@repzin/api';
import {
  buildGym,
  buildPlatformTenantDetail,
  expectNoAxeViolations,
  server,
} from '@repzin/test-utils';
import {
  getSupportReason,
  useSupportModeStore,
} from '../../shared/support-mode/support-mode.store';

const sdk = vi.hoisted(() => ({ user: { id: 'user_1', email: 'op@example.com' } }));

vi.mock('@workos-inc/authkit-react', () => ({
  AuthKitProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useAuth: () => ({
    isLoading: false,
    user: sdk.user,
    signIn: vi.fn(),
    signUp: vi.fn(),
    signOut: vi.fn(),
    getAccessToken: vi.fn(async () => 'token'),
  }),
}));

const { CONSOLE_RETURN_TO, RepzinAuthProvider } = await import('@repzin/auth');
const { consoleRoutes } = await import('../../app/router');

const TENANT = '00000000-0000-4000-8000-000000000001';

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
        getSupportReason={getSupportReason}
        onNavigate={(p) => void router.navigate(p, { replace: true })}
      >
        <RouterProvider router={router} />
      </RepzinAuthProvider>
    </QueryClientProvider>,
  );
  return router;
}

/** What the API saw: the reason header, per request. */
function serve(status = 'active') {
  const seen: Array<{ method: string; reason: string | null }> = [];
  const record = (request: Request) =>
    seen.push({ method: request.method, reason: request.headers.get('x-support-reason') });
  server.use(
    http.get('*/api/v1/platform/me', () =>
      HttpResponse.json({
        workosUserId: 'user_1',
        email: 'op@example.com',
        emailVerified: true,
        operator: { id: 'op1', name: 'Me Operator', status: 'active' },
        pendingInvitation: null,
      }),
    ),
    http.get('*/api/v1/platform/tenants/:id', () =>
      HttpResponse.json(buildPlatformTenantDetail({ id: TENANT, name: 'Test Gym', status })),
    ),
    http.get('*/api/v1/tenants/:id/gyms', ({ request }) => {
      record(request);
      return HttpResponse.json([buildGym({ id: 'g1', gymName: 'Kandy City', version: 2 })]);
    }),
    http.patch('*/api/v1/tenants/:id/gyms/:gid', ({ request }) => {
      record(request);
      return HttpResponse.json(buildGym({ id: 'g1', gymName: 'Kandy Central', version: 3 }));
    }),
  );
  return seen;
}

async function enterSupportMode(reason: string) {
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: 'Open in support mode' }));
  const dialog = await screen.findByRole('dialog');
  await user.type(within(dialog).getByLabelText('Reason'), reason);
  await user.click(within(dialog).getByRole('button', { name: 'Continue' }));
  return user;
}

describe('console support mode', () => {
  beforeEach(() => {
    cleanup();
    useSupportModeStore.getState().exit();
  });

  it('redirects a reload to the detail page and opens the reason dialog', async () => {
    serve();
    const router = renderAt(`/businesses/${TENANT}/support/branches`);
    expect(
      await screen.findByRole('dialog', { name: 'Open in support mode' }, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/businesses/${TENANT}`);
  });

  it('refuses an emoji reason with a clear message and does not enter', async () => {
    serve();
    renderAt(`/businesses/${TENANT}`);
    await enterSupportMode('😀');
    expect(await screen.findByText(/English letters, numbers and punctuation only/)).toBeVisible();
    expect(useSupportModeStore.getState().tenantId).toBeNull();
  });

  it('sends the reason on writes only, then shows the bar and exits cleanly', async () => {
    const seen = serve();
    const router = renderAt(`/businesses/${TENANT}`);
    const user = await enterSupportMode('Fixing branch hours');

    // Landed inside the business, with the bar and the owner-style nav.
    expect(await screen.findByText('Viewing as Repzin support')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/businesses/${TENANT}/support/branches`);
    expect(screen.getByText('Fixing branch hours')).toBeInTheDocument();

    await user.click(await screen.findByRole('button', { name: 'Edit Kandy City' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit branch' });
    const name = within(dialog).getByLabelText('Branch name');
    await user.clear(name);
    await user.type(name, 'Kandy Central');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(seen.some((r) => r.method === 'PATCH')).toBe(true));
    expect(seen.filter((r) => r.method === 'GET').every((r) => r.reason === null)).toBe(true);
    expect(seen.find((r) => r.method === 'PATCH')?.reason).toBe('Fixing branch hours');

    await user.click(screen.getByRole('button', { name: 'Exit' }));
    await waitFor(() => expect(router.state.location.pathname).toBe(`/businesses/${TENANT}`));
    expect(getSupportReason(TENANT)).toBeNull();
  });

  it('is read-only for a suspended business', async () => {
    serve('suspended');
    renderAt(`/businesses/${TENANT}`);
    await enterSupportMode('Looking at it');
    expect(await screen.findAllByText('Kandy City')).not.toHaveLength(0);
    expect(screen.queryByRole('button', { name: 'Add branch' })).not.toBeInTheDocument();
  });

  it('does not offer support mode for a business still being reviewed', async () => {
    serve('provisioning');
    renderAt(`/businesses/${TENANT}`);
    await screen.findByRole('heading', { name: /Test Gym/ });
    expect(screen.queryByRole('button', { name: 'Open in support mode' })).not.toBeInTheDocument();
  });

  it('has no axe violations on the reason dialog', async () => {
    serve();
    renderAt(`/businesses/${TENANT}`);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Open in support mode' }));
    await screen.findByRole('dialog');
    await expectNoAxeViolations(document.body);
  });
});
