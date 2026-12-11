import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '@repzin/api';
import { bindUserScopedStores } from '@repzin/lib';
import {
  buildMe,
  buildMeTenant,
  buildProblem,
  expectNoAxeViolations,
  mockGet,
  server,
} from '@repzin/test-utils';
import { useToastStore } from '@repzin/ui';

const sdk = vi.hoisted(() => ({
  user: { id: 'user_1', email: 'new@example.com', firstName: 'Nimal' } as {
    id: string;
    email: string;
    firstName: string;
  } | null,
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
const { portalRoutes } = await import('../../app/router');
const { useDraftStore } = await import('./draft.store');

const VALID = {
  tenantName: 'Test Lift Club',
  tenantCode: 'test-lift-club',
  contactPhone: '',
  contactEmail: '',
  ownerName: 'Nimal Perera',
  ownerPhone: '077 123 4567',
  gymName: 'Main',
  gymCode: 'main',
  gymAddress: '',
  gymPhone: '',
  registrationFeeAmount: '2500',
};

function renderAt(path: string) {
  const router = createMemoryRouter(portalRoutes, { initialEntries: [path] });
  const queryClient = createQueryClient();
  const view = render(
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
  return { router, ...view };
}

const meBody = (o: object = {}) =>
  buildMe({
    email: 'new@example.com',
    emailVerified: true,
    tenants: [],
    pendingInvitations: [],
    application: null,
    ...o,
  });
const serveMe = (body: object) => server.use(mockGet('/api/v1/me', body));

function fillDraft() {
  const s = useDraftStore.getState();
  s.saveStep('business', VALID);
  s.saveStep('owner', VALID);
  s.saveStep('branch', VALID);
  s.saveStep('fee', VALID);
}

const toasts = () => useToastStore.getState().toasts.map((t) => t.message);

describe('onboarding', () => {
  beforeEach(() => {
    cleanup();
    bindUserScopedStores('user_1');
    useDraftStore.getState().clear();
    useToastStore.setState({ toasts: [] });
  });

  describe('welcome', () => {
    it('shows invitations with the right wording and no Accept when expired', async () => {
      serveMe(
        meBody({
          pendingInvitations: [
            {
              employeeId: 'e1',
              tenantId: 't1',
              tenantName: 'Galle Gym',
              isOwner: true,
              expiresAt: '2099-01-01T00:00:00Z',
            },
            {
              employeeId: 'e2',
              tenantId: 't2',
              tenantName: 'Kandy Club',
              isOwner: false,
              expiresAt: '2020-01-01T00:00:00Z',
            },
          ],
        }),
      );
      renderAt('/welcome');
      expect(await screen.findByText('Welcome, Nimal.')).toBeInTheDocument();
      expect(screen.getByText(/Invited you as an owner/)).toBeInTheDocument();
      expect(screen.getByText(/Ask the business to invite you again/)).toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: 'Accept' })).toHaveLength(1);
      expect(screen.queryByRole('button', { name: /decline/i })).toBeNull();
    });

    it('accepting goes to the business', async () => {
      const invite = {
        employeeId: 'e1',
        tenantId: 't1',
        tenantName: 'Galle Gym',
        isOwner: false,
        expiresAt: null,
      };
      let accepted = false;
      server.use(
        http.get('*/api/v1/me', () =>
          HttpResponse.json(
            accepted
              ? meBody({
                  tenants: [
                    buildMeTenant({ tenantId: 't1', tenantCode: 'galle', tenantName: 'Galle Gym' }),
                  ],
                })
              : meBody({ pendingInvitations: [invite] }),
          ),
        ),
        http.post('*/api/v1/invitations/e1/accept', () => {
          accepted = true;
          return new HttpResponse(null, { status: 204 });
        }),
      );
      const { router } = renderAt('/welcome');
      await userEvent.click(await screen.findByRole('button', { name: 'Accept' }));
      await waitFor(() => expect(router.state.location.pathname).toBe('/b/galle'));
      expect(toasts()).toContain("You've joined Galle Gym");
    });

    it.each([
      ['invitation.expired', 409, 'invitation'],
      ['resource.not_found', 404, 'no longer available'],
    ])('shows a message for %s', async (code, status, text) => {
      serveMe(
        meBody({
          pendingInvitations: [
            { employeeId: 'e1', tenantId: 't1', tenantName: 'G', isOwner: false, expiresAt: null },
          ],
        }),
      );
      server.use(
        http.post('*/api/v1/invitations/e1/accept', () =>
          HttpResponse.json(buildProblem(code, status), {
            status,
            headers: { 'content-type': 'application/problem+json' },
          }),
        ),
      );
      renderAt('/welcome');
      await userEvent.click(await screen.findByRole('button', { name: 'Accept' }));
      await waitFor(() => expect(toasts().join(' ').toLowerCase()).toContain(text.toLowerCase()));
    });

    it('explains an email mismatch with a sign out', async () => {
      serveMe(
        meBody({
          pendingInvitations: [
            { employeeId: 'e1', tenantId: 't1', tenantName: 'G', isOwner: false, expiresAt: null },
          ],
        }),
      );
      server.use(
        http.post('*/api/v1/invitations/e1/accept', () =>
          HttpResponse.json(buildProblem('invitation.email_mismatch', 409), {
            status: 409,
            headers: { 'content-type': 'application/problem+json' },
          }),
        ),
      );
      renderAt('/welcome');
      await userEvent.click(await screen.findByRole('button', { name: 'Accept' }));
      expect(await screen.findByText(/sent to another email address/)).toBeInTheDocument();
    });

    it('says Continue setup when a draft exists', async () => {
      serveMe(meBody());
      useDraftStore.getState().saveStep('business', VALID);
      renderAt('/welcome');
      expect(await screen.findByRole('link', { name: 'Continue setup' })).toBeInTheDocument();
    });

    it('has no axe violations', async () => {
      serveMe(meBody());
      const { container } = renderAt('/welcome');
      await screen.findByText('Welcome, Nimal.');
      await expectNoAxeViolations(container);
    });
  });

  describe('business step', () => {
    it('fills the ID from the name until the ID is edited', async () => {
      serveMe(meBody());
      server.use(mockGet('/api/v1/onboarding/tenant-code-availability', { available: true }));
      renderAt('/onboarding/business');
      const name = await screen.findByLabelText('Business name');
      const code = screen.getByLabelText('Business ID');
      await userEvent.type(name, 'Kandy Lift');
      expect(code).toHaveValue('kandy-lift');
      await userEvent.type(code, 'x');
      await userEvent.type(name, ' Club');
      expect(code).toHaveValue('kandy-liftx');
    });

    it('makes no request for an invalid code and debounces valid ones', async () => {
      serveMe(meBody());
      const seen: string[] = [];
      server.use(
        http.get('*/api/v1/onboarding/tenant-code-availability', ({ request }) => {
          seen.push(new URL(request.url).searchParams.get('code') ?? '');
          return HttpResponse.json({ available: true });
        }),
      );
      renderAt('/onboarding/business');
      const code = await screen.findByLabelText('Business ID');
      await userEvent.type(code, 'ab');
      await new Promise((r) => setTimeout(r, 600));
      expect(seen).toEqual([]);
      await userEvent.type(code, 'cdef');
      await waitFor(() => expect(seen).toEqual(['abcdef']));
    });

    it('shows taken', async () => {
      serveMe(meBody());
      server.use(mockGet('/api/v1/onboarding/tenant-code-availability', { available: false }));
      renderAt('/onboarding/business');
      await userEvent.type(await screen.findByLabelText('Business ID'), 'taken-one');
      expect(
        await screen.findByText('That Business ID is taken. Try another.'),
      ).toBeInTheDocument();
    });

    it('on 429 shows the wait message and stops checking', async () => {
      serveMe(meBody());
      let calls = 0;
      server.use(
        http.get('*/api/v1/onboarding/tenant-code-availability', () => {
          calls++;
          return HttpResponse.json(buildProblem('rate_limit.exceeded', 429), {
            status: 429,
            headers: { 'content-type': 'application/problem+json', 'retry-after': '60' },
          });
        }),
      );
      renderAt('/onboarding/business');
      const code = await screen.findByLabelText('Business ID');
      await userEvent.type(code, 'first-code');
      expect(await screen.findByText('Too many checks. Wait a moment.')).toBeInTheDocument();
      await userEvent.type(code, '-two');
      await new Promise((r) => setTimeout(r, 600));
      expect(calls).toBe(1);
    });

    it('keeps typed values after a remount', async () => {
      serveMe(meBody());
      server.use(mockGet('/api/v1/onboarding/tenant-code-availability', { available: true }));
      const first = renderAt('/onboarding/business');
      await userEvent.type(await screen.findByLabelText('Business name'), 'Kandy Lift');
      await waitFor(() => expect(useDraftStore.getState().values.tenantName).toBe('Kandy Lift'));
      first.unmount();
      renderAt('/onboarding/business');
      expect(await screen.findByLabelText('Business name')).toHaveValue('Kandy Lift');
    });
  });

  describe('guard', () => {
    it('sends /onboarding/fee with an empty draft to the first step', async () => {
      serveMe(meBody());
      const { router } = renderAt('/onboarding/fee');
      await waitFor(() => expect(router.state.location.pathname).toBe('/onboarding/business'));
    });

    it('sends unknown steps to the first step', async () => {
      serveMe(meBody());
      const { router } = renderAt('/onboarding/nope');
      await waitFor(() => expect(router.state.location.pathname).toBe('/onboarding/business'));
    });

    it('sends a user with an open application to the status page', async () => {
      serveMe(
        meBody({ application: { tenantId: 't', status: 'provisioning', statusReason: null } }),
      );
      const { router } = renderAt('/onboarding/business');
      await waitFor(() => expect(router.state.location.pathname).toBe('/onboarding/status'));
    });
  });

  describe('submit', () => {
    const problem = (code: string, status: number, extra = {}, headers = {}) =>
      HttpResponse.json(buildProblem(code, status, extra), {
        status,
        headers: { 'content-type': 'application/problem+json', ...headers },
      });

    it('sends every key, then lands on the status page', async () => {
      let body: Record<string, unknown> = {};
      let submitted = false;
      server.use(
        http.get('*/api/v1/me', () =>
          HttpResponse.json(
            submitted
              ? meBody({
                  application: { tenantId: 't', status: 'provisioning', statusReason: null },
                })
              : meBody(),
          ),
        ),
        http.post('*/api/v1/onboarding/submit', async ({ request }) => {
          body = (await request.json()) as Record<string, unknown>;
          submitted = true;
          return HttpResponse.json({ tenantId: 't', status: 'provisioning' }, { status: 201 });
        }),
      );
      fillDraft();
      const { router } = renderAt('/onboarding/review');
      await userEvent.click(await screen.findByRole('button', { name: 'Submit application' }));
      await waitFor(() => expect(router.state.location.pathname).toBe('/onboarding/status'));
      expect(Object.keys(body)).toHaveLength(11);
      expect(body).toMatchObject({
        ownerPhone: '+94771234567',
        registrationFeeAmount: 2500,
        gymPhone: null,
      });
      expect(useDraftStore.getState().submitted?.tenantName).toBe('Test Lift Club');
      expect(useDraftStore.getState().values).toEqual({});
      expect(await screen.findByText('Test Lift Club is with our team.')).toBeInTheDocument();
    });

    it('maps a 400 to the branch step and shows the request-level message', async () => {
      serveMe(meBody());
      server.use(
        http.post('*/api/v1/onboarding/submit', () =>
          problem('validation.failed', 400, {
            errors: { gymCode: ['Bad branch code'], '': ['Request-level'] },
          }),
        ),
      );
      fillDraft();
      const { router } = renderAt('/onboarding/review');
      await userEvent.click(await screen.findByRole('button', { name: 'Submit application' }));
      await waitFor(() => expect(router.state.location.pathname).toBe('/onboarding/branch'));
      expect(await screen.findByText('Bad branch code')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Back' }));
      await userEvent.click(await screen.findByRole('button', { name: 'Back' }));
      await router.navigate('/onboarding/review');
      expect(await screen.findByText('Request-level')).toBeInTheDocument();
    });

    it('maps tenant.code_taken to step 1', async () => {
      serveMe(meBody());
      server.use(
        http.post('*/api/v1/onboarding/submit', () => problem('tenant.code_taken', 409)),
        mockGet('/api/v1/onboarding/tenant-code-availability', { available: true }),
      );
      fillDraft();
      const { router } = renderAt('/onboarding/review');
      await userEvent.click(await screen.findByRole('button', { name: 'Submit application' }));
      await waitFor(() => expect(router.state.location.pathname).toBe('/onboarding/business'));
      expect(
        await screen.findByText('That Business ID is taken. Try another.'),
      ).toBeInTheDocument();
    });

    it('on 429 shows a banner, disables Submit and keeps the draft', async () => {
      serveMe(meBody());
      server.use(
        http.post('*/api/v1/onboarding/submit', () =>
          problem('rate_limit.exceeded', 429, {}, { 'retry-after': '1800' }),
        ),
      );
      fillDraft();
      renderAt('/onboarding/review');
      await userEvent.click(await screen.findByRole('button', { name: 'Submit application' }));
      expect(await screen.findByText(/Try again in 30 minutes/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Submit application' })).toBeDisabled();
      expect(useDraftStore.getState().values.tenantName).toBe('Test Lift Club');
    });

    it('has no axe violations on the review step', async () => {
      serveMe(meBody());
      fillDraft();
      const { container } = renderAt('/onboarding/review');
      await screen.findByText('Review and submit.');
      await expectNoAxeViolations(container);
    });
  });

  describe('status', () => {
    it('shows the pending screen', async () => {
      serveMe(
        meBody({ application: { tenantId: 't', status: 'provisioning', statusReason: null } }),
      );
      const { container } = renderAt('/onboarding/status');
      expect(await screen.findByText('Pending review')).toBeInTheDocument();
      expect(screen.getByText(/new@example.com/)).toBeInTheDocument();
      await expectNoAxeViolations(container);
    });

    it('goes to the business once approved', async () => {
      useDraftStore.getState().markSubmitted(VALID, '2026-12-11T08:00:00Z');
      serveMe(
        meBody({
          tenants: [
            buildMeTenant({ tenantId: 't', tenantCode: 'test-lift-club', tenantStatus: 'active' }),
          ],
        }),
      );
      const { router } = renderAt('/onboarding/status');
      await waitFor(() => expect(router.state.location.pathname).toBe('/b/test-lift-club'));
      expect(toasts()).toContain("You're live! Welcome to Repzin.");
      expect(useDraftStore.getState().submitted).toBeUndefined();
    });

    it('shows a rejection reason as text and prefills when applying again', async () => {
      useDraftStore.getState().markSubmitted(VALID, '2026-12-11T08:00:00Z');
      serveMe(
        meBody({
          application: { tenantId: 't', status: 'rejected', statusReason: 'Fix <b>this</b>' },
        }),
      );
      const { router } = renderAt('/onboarding/status');
      expect(await screen.findByText('Fix <b>this</b>')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Edit and apply again' }));
      await waitFor(() => expect(router.state.location.pathname).toBe('/onboarding/business'));
      expect(await screen.findByLabelText('Business name')).toHaveValue('Test Lift Club');
    });
  });
});
