import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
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
    expect(await screen.findByRole('heading', { name: 'Home' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Branch view' })).toHaveValue('g');
    for (const link of screen.getAllByRole('link', { name: 'Branches' })) {
      expect(link).toHaveAttribute('href', '/b/kandy/branches?branch=g');
    }
  });

  it('lets a receptionist register at their branch while keeping approval controls hidden', async () => {
    serveMe(
      me({
        tenants: [
          tenant({
            tenantCode: 'kandy',
            tenantId: 't',
            isOwner: false,
            permissions: ['members.read', 'members.create'],
            gyms: [
              {
                gymId: 'g',
                gymCode: 'hq',
                gymName: 'HQ',
                gymStatus: 'active',
                role: 'receptionist',
              },
            ],
          }),
        ],
      }),
    );
    const profile = {
      id: 'm',
      memberNumber: 'M-000001',
      name: 'Sample Member',
      phoneNumber: null,
      emergencyPhoneNumber: null,
      version: 1,
      registrations: [
        {
          id: 'r',
          gymId: 'g',
          gymName: 'HQ',
          status: 'pending',
          registeredAt: '2026-12-01T08:00:00Z',
          approvedAt: null,
          approvedByEmployeeId: null,
          approvedBy: null,
          reason: null,
          enrollmentMethod: 'face',
          version: 1,
        },
      ],
    };
    const submitted = vi.fn();
    server.use(
      http.post('*/api/v1/tenants/t/members/branches/g/registrations', async ({ request }) => {
        submitted(await request.json());
        return HttpResponse.json(profile, { status: 201 });
      }),
      mockGet('/api/v1/tenants/t/members', { items: [profile], page: 1, pageSize: 25, total: 1 }),
      mockGet('/api/v1/tenants/t/members/m', profile),
      mockGet('/api/v1/tenants/t/gyms/g/member-join-link', {
        code: 'a844fd81-4de0-4bfc-86a7-d7f38b0b9408',
      }),
    );
    const router = renderAt('/b/kandy/members?branch=g');
    expect(await screen.findByRole('link', { name: /sample member/i })).toHaveAttribute(
      'href',
      '/b/kandy/members/m?branch=g',
    );
    expect(screen.getByRole('link', { name: 'Register member' })).toHaveAttribute(
      'href',
      '/b/kandy/members/new?branch=g',
    );
    await userEvent.click(screen.getByRole('link', { name: 'Register member' }));
    const form = await screen.findByRole('heading', { name: /register member/i });
    expect(form).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Gym' })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'Gym' })).toHaveValue('g');
    await userEvent.type(screen.getByRole('textbox', { name: 'Full name' }), 'Sample Member');
    await userEvent.type(screen.getByRole('textbox', { name: 'Mobile number' }), '0700000000');
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Emergency contact phone' }),
      '0110000000',
    );
    expect(screen.queryByRole('combobox', { name: 'Enrollment method' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Submit for approval' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/b/kandy/members/m'));
    expect(submitted).toHaveBeenCalledExactlyOnceWith({
      name: 'Sample Member',
      phoneNumber: '+94700000000',
      emergencyPhoneNumber: '0110000000',
    });
    expect(await screen.findByRole('heading', { name: /sample member/i })).toBeInTheDocument();
    expect(
      screen.queryByRole('combobox', { name: 'Change registration status' }),
    ).not.toBeInTheDocument();
  });

  it('selects the owner’s only active gym automatically', async () => {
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
    renderAt('/b/kandy/members/new');
    const gym = await screen.findByRole('combobox', { name: 'Gym' });
    expect(gym).toHaveValue('g');
    expect(gym).toBeEnabled();
  });

  it('allows anonymous applicants to skip optional details and submit to the linked gym', async () => {
    sdk.user = null;
    const submitted = vi.fn();
    const code = 'a844fd81-4de0-4bfc-86a7-d7f38b0b9408';
    server.use(
      mockGet(`/api/v1/member-join/${code}`, {
        gymName: 'Kandy Central',
        tenantName: 'Kandy Lift Club',
      }),
      http.post(`*/api/v1/member-join/${code}`, async ({ request }) => {
        submitted(await request.json());
        return new HttpResponse(null, { status: 204 });
      }),
    );
    renderAt(`/join/${code}?branch=ignored`);
    expect(await screen.findByRole('textbox', { name: 'Gym' })).toHaveValue('Kandy Central');
    expect(screen.getByRole('textbox', { name: 'Gym' })).toHaveAttribute('readonly');
    await userEvent.type(screen.getByRole('textbox', { name: 'Full name' }), 'Sample Applicant');
    await userEvent.type(screen.getByRole('textbox', { name: 'Mobile number' }), '0700000000');
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Emergency contact phone' }),
      '0110000000',
    );
    expect(screen.queryByRole('combobox', { name: 'Enrollment method' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByRole('heading', { name: 'Additional information' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Skip and submit' }));
    expect(
      await screen.findByRole('heading', { name: 'Registration request sent' }),
    ).toBeInTheDocument();
    expect(submitted).toHaveBeenCalledExactlyOnceWith({
      submissionId: expect.any(String),
      name: 'Sample Applicant',
      phoneNumber: '+94700000000',
      emergencyPhoneNumber: '0110000000',
      dateOfBirth: null,
      gender: null,
      heightCm: null,
      weightKg: null,
      website: null,
    });
    expect(sdk.signIn).not.toHaveBeenCalled();
  });

  it('shows the branch registration URL and copies it for staff', async () => {
    const user = userEvent.setup();
    const code = 'a844fd81-4de0-4bfc-86a7-d7f38b0b9408';
    serveMe(
      me({
        tenants: [
          tenant({
            tenantCode: 'kandy',
            tenantId: 't',
            isOwner: false,
            permissions: ['members.create', 'members.read'],
            gyms: [
              {
                gymId: 'g',
                gymCode: 'hq',
                gymName: 'HQ',
                gymStatus: 'active',
                role: 'receptionist',
              },
            ],
          }),
        ],
      }),
    );
    server.use(
      mockGet('/api/v1/tenants/t/gyms/g/member-join-link', { code }),
      mockGet('/api/v1/tenants/t/members', { items: [], page: 1, pageSize: 25, total: 0 }),
      mockGet('/api/v1/tenants/t/gyms/g/member-join-requests', {
        items: [],
        page: 1,
        pageSize: 25,
        total: 0,
      }),
    );
    const router = renderAt('/b/kandy/members?branch=g');
    const url = `${window.location.origin}/join/${code}`;
    expect(await screen.findByRole('link', { name: url })).toHaveAttribute('href', url);
    await user.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(await screen.findByRole('button', { name: 'Link copied' })).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(url);
    await router.navigate('/b/kandy/members/requests?branch=g');
    expect(
      await screen.findByRole('heading', { name: 'Registration requests' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('No pending requests on this page')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copy link' })).not.toBeInTheDocument();
  });

  it('shows pending registration counts for all gyms and the selected gym', async () => {
    serveMe(
      me({
        tenants: [
          tenant({
            tenantCode: 'kandy',
            tenantId: 't',
            gyms: [
              { gymId: 'g', gymCode: 'hq', gymName: 'HQ', gymStatus: 'active', role: null },
              { gymId: 'g2', gymCode: 'north', gymName: 'North', gymStatus: 'active', role: null },
            ],
          }),
        ],
      }),
    );
    server.use(
      mockGet('/api/v1/tenants/t/members', { items: [], page: 1, pageSize: 25, total: 0 }),
      mockGet('/api/v1/tenants/t/gyms/g/member-join-requests', {
        items: [],
        page: 1,
        pageSize: 25,
        total: 2,
      }),
      mockGet('/api/v1/tenants/t/gyms/g2/member-join-requests', {
        items: [],
        page: 1,
        pageSize: 25,
        total: 0,
      }),
      mockGet('/api/v1/tenants/t/gyms/g/member-join-link', { code: 'hq-code' }),
      mockGet('/api/v1/tenants/t/gyms/g2/member-join-link', { code: 'north-code' }),
    );
    const router = renderAt('/b/kandy');
    expect(
      await screen.findAllByRole('link', { name: 'Members, 2 pending registration requests' }),
    ).toHaveLength(2);
    await router.navigate('/b/kandy/members');
    expect(await screen.findByLabelText('2 pending requests')).toBeInTheDocument();
    await router.navigate('/b/kandy/members?branch=g2');
    expect(await screen.findByRole('link', { name: 'Registration requests' })).toHaveAttribute(
      'href',
      '/b/kandy/members/requests?branch=g2',
    );
    expect(screen.queryByLabelText('2 pending requests')).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Members' })).toHaveLength(2);
    await router.navigate('/b/kandy/members?branch=g');
    expect(await screen.findByLabelText('2 pending requests')).toBeInTheDocument();
  });

  it('purchases a shared package with searchable members and retries the same interrupted payment', async () => {
    serveMe(
      me({
        tenants: [
          tenant({
            tenantCode: 'kandy',
            tenantId: 't',
            isOwner: false,
            permissions: [
              'members.read',
              'subscriptions.sell',
              'payments.collect',
              'payments.read',
            ],
            gyms: [
              {
                gymId: 'g',
                gymCode: 'hq',
                gymName: 'HQ',
                gymStatus: 'active',
                role: 'receptionist',
              },
            ],
          }),
        ],
      }),
    );
    const one = { id: 'm1', name: 'First Member', memberNumber: 'M-001' };
    const two = { id: 'm2', name: 'Second Member', memberNumber: 'M-002' };
    const requests: Record<string, unknown>[] = [];
    let releaseFirstPayment!: () => void;
    server.use(
      mockGet('/api/v1/tenants/t/gyms/g/purchases', { items: [], page: 1, pageSize: 25, total: 0 }),
      mockGet('/api/v1/tenants/t/gyms/g/purchase-packages', [
        { id: 'p', name: 'Two members', months: 3, price: 10000, maxMembers: 2, version: 4 },
      ]),
      http.get('*/api/v1/tenants/t/members', ({ request }) => {
        const query = new URL(request.url).searchParams;
        expect(query.get('gymId')).toBe('g');
        expect(query.get('status')).toBe('approved');
        return HttpResponse.json({
          items: [one, two]
            .filter((member) =>
              member.name.toLowerCase().includes((query.get('search') ?? '').toLowerCase()),
            )
            .map((member) => ({ ...member, phoneNumber: null })),
          page: 1,
          pageSize: 25,
          total: 2,
        });
      }),
      http.post('*/api/v1/tenants/t/gyms/g/purchases', async ({ request }) => {
        requests.push((await request.json()) as Record<string, unknown>);
        if (requests.length === 1) {
          await new Promise<void>((resolve) => {
            releaseFirstPayment = resolve;
          });
          return HttpResponse.error();
        }
        return HttpResponse.json({
          id: 's',
          gymId: 'g',
          packageId: 'p',
          packageName: 'Two members',
          months: 3,
          includedMembers: 2,
          startsOn: '2027-01-01',
          endsOn: '2027-04-01',
          packageVersion: 4,
          paymentId: 'payment',
          amount: 10000,
          paymentMethod: 'cash',
          externalReference: null,
          paidAt: '2027-01-01T06:00:00Z',
          receivedBy: 'Receptionist',
          payer: one,
          members: [one, two],
        });
      }),
    );
    renderAt('/b/kandy/purchases');
    await userEvent.click(await screen.findByRole('button', { name: 'Purchase package' }));
    const confirm = await screen.findByRole('button', { name: 'Confirm payment' });
    expect(confirm).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(confirm);
    expect(screen.getByRole('alert')).toHaveTextContent('Select a package.');
    expect(screen.getByRole('alert')).toHaveTextContent('Select a paying member.');
    expect(screen.getByRole('alert')).toHaveTextContent('Add at least one subscription member.');
    expect(requests).toHaveLength(0);
    await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Package' }), 'p');
    expect(screen.getByRole('alert')).not.toHaveTextContent('Select a package.');
    const date = screen.getByLabelText('Start date');
    await userEvent.clear(date);
    await userEvent.click(confirm);
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a start date.');
    expect(requests).toHaveLength(0);
    await userEvent.type(date, '2027-01-01');
    await userEvent.type(screen.getByRole('combobox', { name: 'Paying member' }), 'First');
    await userEvent.click(await screen.findByRole('option', { name: /First Member/ }));
    expect(screen.getByText('First Member · M-001', { selector: 'span' })).toBeInTheDocument();
    await userEvent.type(
      screen.getByRole('combobox', { name: 'Add subscription member' }),
      'Second',
    );
    await screen.findByRole('option', { name: /Second Member/ });
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(screen.getByRole('heading', { name: 'Subscription members (2/2)' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(confirm).not.toHaveAttribute('aria-disabled');
    await userEvent.click(screen.getByRole('button', { name: /Confirm payment/ }));
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(confirm).toBeDisabled();
    expect(confirm).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(confirm);
    expect(requests).toHaveLength(1);
    releaseFirstPayment();
    await userEvent.click(
      await screen.findByRole('button', { name: 'Retry payment confirmation' }),
    );
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Package purchased and payment recorded.',
    );
    expect(requests).toHaveLength(2);
    expect(requests[1]).toEqual(requests[0]);
    expect(requests[0]).toMatchObject({
      packageId: 'p',
      expectedPackageVersion: 4,
      payingMemberId: 'm1',
      memberIds: ['m1', 'm2'],
      startsOn: '2027-01-01',
      paymentMethod: 'cash',
      externalReference: null,
    });
    expect(screen.getByText('2027-01-01 to 2027-03-31')).toBeInTheDocument();
  });

  it('lets owners choose a gym directly before entering a payment', async () => {
    serveMe(
      me({
        tenants: [
          tenant({
            tenantCode: 'kandy',
            tenantId: 't',
            gyms: [
              { gymId: 'g', gymCode: 'hq', gymName: 'Central', gymStatus: 'active', role: null },
              { gymId: 'g2', gymCode: 'north', gymName: 'North', gymStatus: 'active', role: null },
              {
                gymId: 'g3',
                gymCode: 'old',
                gymName: 'Old gym',
                gymStatus: 'inactive',
                role: null,
              },
            ],
          }),
        ],
      }),
    );
    server.use(
      mockGet('/api/v1/tenants/t/gyms/g2/purchase-packages', [
        { id: 'p', name: 'Monthly', months: 1, price: 4000, maxMembers: 1, version: 1 },
      ]),
    );
    renderAt('/b/kandy/purchases?new=1');
    const north = await screen.findByRole('button', { name: 'North' });
    expect(screen.queryByRole('button', { name: 'Old gym' })).not.toBeInTheDocument();
    await userEvent.click(north);
    expect(await screen.findByRole('combobox', { name: 'Package' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute(
      'href',
      '/b/kandy?branch=g2',
    );
  });

  it('opens payment entry from Home and shows scoped payment history and metrics', async () => {
    serveMe(
      me({
        tenants: [
          tenant({
            tenantCode: 'kandy',
            tenantId: 't',
            gyms: [{ gymId: 'g', gymCode: 'hq', gymName: 'HQ', gymStatus: 'active', role: null }],
          }),
        ],
      }),
    );
    const filters: string[] = [];
    server.use(
      http.get('*/api/v1/tenants/t/payments', ({ request }) => {
        const url = new URL(request.url);
        filters.push(url.search);
        const dated = url.searchParams.get('from') === '2027-01-01';
        return HttpResponse.json({
          page: 1,
          pageSize: 25,
          total: 1,
          metrics: {
            paymentCount: 1,
            totalCollected: dated ? 4000 : 10000,
            membershipCollected: dated ? 4000 : 10000,
            registrationFeesCollected: 0,
          },
          items: [
            {
              id: 'payment-one',
              subscriptionId: 's',
              purpose: 'membership',
              amount: dated ? 4000 : 10000,
              method: 'cash',
              externalReference: null,
              paidAt: '2027-01-02T06:00:00Z',
              receivedBy: 'Cashier',
              gymId: 'g',
              gymName: 'HQ',
              payer: { id: 'm', name: 'Paying Member', memberNumber: 'M-001' },
            },
          ],
        });
      }),
      mockGet('/api/v1/tenants/t/gyms/g/purchase-packages', [
        { id: 'p', name: 'Monthly', months: 1, price: 4000, maxMembers: 1, version: 1 },
      ]),
    );
    const router = renderAt('/b/kandy?branch=g');
    const add = await screen.findByRole('link', { name: 'Add payment' });
    expect(add).toHaveAttribute('href', '/b/kandy/purchases?new=1&branch=g');
    await userEvent.click(screen.getByRole('link', { name: 'View payments' }));
    expect(await screen.findByRole('heading', { name: 'Payments' })).toBeInTheDocument();
    expect(await screen.findByText('Paying Member')).toBeInTheDocument();
    await userEvent.click(screen.getByText('Paying Member'));
    expect(screen.getByText('Paying Member').closest('details')).toHaveAttribute('open');
    expect(screen.getByText('Cashier')).toBeVisible();
    expect(screen.getByText('Total collected')).toBeInTheDocument();
    expect(screen.getByText('Package payments')).toBeInTheDocument();
    expect(filters.some((query) => query.includes('gymId=g'))).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Today' }));
    const today = (screen.getByLabelText('Through date') as HTMLInputElement).value;
    expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(screen.getByLabelText('From date')).toHaveValue(today);
    await userEvent.click(screen.getByRole('button', { name: 'Month to date' }));
    expect(screen.getByLabelText('From date')).toHaveValue(today.slice(0, 7) + '-01');
    await userEvent.click(screen.getByRole('button', { name: 'Clear dates' }));
    expect(screen.getByLabelText('Through date')).toHaveValue('');
    await userEvent.type(screen.getByLabelText('From date'), '2027-01-01');
    await waitFor(() =>
      expect(filters.some((query) => query.includes('from=2027-01-01'))).toBe(true),
    );
    await userEvent.click(screen.getByRole('link', { name: 'Add payment' }));
    expect(await screen.findByRole('combobox', { name: 'Package' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/b/kandy/purchases');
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
