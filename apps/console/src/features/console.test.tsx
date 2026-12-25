import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '@repzin/api';
import {
  buildOperator,
  buildPlatformTenantDetail,
  buildPlatformTenantListItem,
  buildProblem,
  expectNoAxeViolations,
  server,
} from '@repzin/test-utils';
import { useToastStore } from '@repzin/ui';

const sdk = vi.hoisted(() => ({
  user: { id: 'user_1', email: 'op@example.com' } as { id: string; email: string } | null,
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
const { consoleRoutes } = await import('../app/router');

const ME_ID = '00000000-0000-4000-8000-0000000000aa';
const COUNTS = { provisioning: 2, active: 5, suspended: 1, rejected: 0, total: 8 };

function renderAt(path: string) {
  const router = createMemoryRouter(consoleRoutes, { initialEntries: [path] });
  const queryClient = createQueryClient();
  const view = render(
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
  return { router, ...view };
}

const paged = <T,>(items: T[], total = items.length) => ({ items, page: 1, pageSize: 25, total });
const problem = (code: string, status: number, extra = {}) =>
  HttpResponse.json(buildProblem(code, status, extra), {
    status,
    headers: { 'content-type': 'application/problem+json' },
  });

/** Registers the always-needed endpoints and returns a request log. */
function serve(
  overrides: { tenants?: unknown[]; counts?: object; operators?: unknown[]; detail?: object } = {},
) {
  const log: string[] = [];
  server.use(
    http.get('*/api/v1/platform/me', () =>
      HttpResponse.json({
        workosUserId: 'user_1',
        email: 'op@example.com',
        emailVerified: true,
        operator: { id: ME_ID, name: 'Me Operator', status: 'active' },
        pendingInvitation: null,
      }),
    ),
    http.get('*/api/v1/platform/tenants/counts', () => {
      log.push('counts');
      return HttpResponse.json(overrides.counts ?? COUNTS);
    }),
    http.get('*/api/v1/platform/tenants', ({ request }) => {
      const url = new URL(request.url);
      log.push(`tenants?${url.searchParams.toString()}`);
      return HttpResponse.json(paged(overrides.tenants ?? [buildPlatformTenantListItem()]));
    }),
    http.get('*/api/v1/platform/tenants/:id', ({ params }) => {
      log.push(`detail:${String(params.id)}`);
      return HttpResponse.json(overrides.detail ?? buildPlatformTenantDetail());
    }),
    http.get('*/api/v1/platform/operators', ({ request }) => {
      log.push(`operators?${new URL(request.url).searchParams.toString()}`);
      return HttpResponse.json(
        paged(overrides.operators ?? [buildOperator()], overrides.operators?.length ?? 1),
      );
    }),
  );
  return log;
}

const toasts = () => useToastStore.getState().toasts.map((t) => t.message);

describe('console', () => {
  beforeEach(() => {
    cleanup();
    useToastStore.setState({ toasts: [] });
  });

  describe('home', () => {
    it('makes exactly three requests and shows the counts', async () => {
      const log = serve();
      renderAt('/');
      expect(await screen.findByText('2 waiting')).toBeInTheDocument();
      expect(screen.getByText('5')).toBeInTheDocument();
      expect(log.filter((l) => l === 'counts')).toHaveLength(1);
      expect(log.filter((l) => l.startsWith('tenants?'))).toHaveLength(1);
      expect(log.filter((l) => l.startsWith('operators?'))).toHaveLength(1);
      expect(log.some((l) => l.startsWith('detail'))).toBe(false);
    });

    it('survives a failing counts request', async () => {
      serve();
      server.use(
        http.get('*/api/v1/platform/tenants/counts', () => problem('authorization.forbidden', 403)),
      );
      renderAt('/');
      expect(await screen.findByText(/Couldn't load the counts/)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Start reviewing' })).toBeInTheDocument();
    });

    it('has no axe violations', async () => {
      serve();
      const { container } = renderAt('/');
      await screen.findByText('2 waiting');
      await expectNoAxeViolations(container);
    });
  });

  describe('businesses list', () => {
    it('shows readiness on provisioning rows only and never fetches details', async () => {
      const log = serve({
        tenants: [
          buildPlatformTenantListItem({ id: 'a', name: 'Ready Gym', readyToActivate: true }),
          buildPlatformTenantListItem({
            id: 'b',
            name: 'Waiting Gym',
            readyToActivate: false,
            ownerStatus: 'invited',
          }),
          buildPlatformTenantListItem({
            id: 'c',
            name: 'Live Gym',
            status: 'active',
            readyToActivate: false,
          }),
        ],
      });
      renderAt('/businesses');
      expect(await screen.findByText('Ready Gym')).toBeInTheDocument();
      expect(screen.getAllByText('Ready')).toHaveLength(1);
      expect(screen.getAllByText('Owner not ready')).toHaveLength(1);
      expect(screen.getByText("Owner hasn't accepted yet")).toBeInTheDocument();
      expect(log.some((l) => l.startsWith('detail'))).toBe(false);
    });

    it('falls back from a bogus URL and sends q as a query parameter', async () => {
      const log = serve();
      renderAt('/businesses?status=bogus&page=-3');
      await screen.findByText('Test Gym');
      expect(log.find((l) => l.startsWith('tenants?'))).toBe('tenants?page=1&pageSize=25');
      await userEvent.type(screen.getByLabelText('Search businesses'), 'a%b');
      await waitFor(() => expect(log.some((l) => l.includes('q=a%25b'))).toBe(true));
    });

    it('debounces typing into one request', async () => {
      const log = serve();
      renderAt('/businesses');
      await screen.findByText('Test Gym');
      const before = log.filter((l) => l.startsWith('tenants?')).length;
      await userEvent.type(screen.getByLabelText('Search businesses'), 'kandy');
      await waitFor(() => expect(log.some((l) => l.includes('q=kandy'))).toBe(true));
      const fresh = log.filter((l) => l.startsWith('tenants?')).slice(before);
      expect(fresh.filter((l) => l.includes('q=')).length).toBe(1);
    });

    it('hides tab counts while searching and keeps q when changing tab', async () => {
      serve();
      const { router } = renderAt('/businesses?q=abc');
      await screen.findByText('Test Gym');
      expect(screen.queryByText('(2)')).toBeNull();
      await userEvent.click(screen.getByRole('link', { name: /Active/ }));
      await waitFor(() => expect(router.state.location.search).toBe('?status=active&q=abc'));
    });

    it('offers Clear search on an empty result', async () => {
      serve({ tenants: [] });
      renderAt('/businesses?q=zzz');
      expect(await screen.findByText('No businesses match "zzz"')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Clear search' })).toBeInTheDocument();
    });

    it('has no axe violations', async () => {
      serve();
      const { container } = renderAt('/businesses');
      await screen.findByText('Test Gym');
      await expectNoAxeViolations(container);
    });
  });

  describe('business detail', () => {
    const id = '00000000-0000-4000-8000-000000000001';

    it('copies a new relay serial and assigns an initially unlinked terminal', async () => {
      const user = userEvent.setup();
      const detail = buildPlatformTenantDetail();
      const gym = detail.gyms[0]!;
      serve({ detail });
      const root = `*/api/v1/platform/tenants/${id}/gyms/${gym.id}`;
      const uuid = '00000000-0000-4000-8000-000000000004';
      const relay = { id: uuid, name: 'Lobby', serialNumber: uuid };
      const terminal = {
        id: '00000000-0000-4000-8000-000000000005',
        name: 'Gate',
        terminalSerial: '001-A',
        reverseRelayId: null,
        version: 1,
      };
      const requests: unknown[] = [];
      server.use(
        http.post(`${root}/reverse-relays`, async ({ request }) => {
          requests.push(await request.json());
          gym.reverseRelays = [relay];
          return HttpResponse.json(relay, { status: 201 });
        }),
        http.post(`${root}/terminals`, async ({ request }) => {
          requests.push(await request.json());
          gym.terminals = [terminal];
          return HttpResponse.json(terminal, { status: 201 });
        }),
        http.put(`${root}/terminals/${terminal.id}/reverse-relay`, async ({ request }) => {
          requests.push(await request.json());
          const assigned = { ...terminal, reverseRelayId: uuid, version: 2 };
          gym.terminals = [assigned];
          return HttpResponse.json(assigned);
        }),
      );
      renderAt(`/businesses/${id}`);
      const click = async (name: string) => user.click(await screen.findByRole('button', { name }));
      await click('Add reverse relay');
      await user.type(screen.getByLabelText('Relay name'), 'Lobby');
      await user.type(screen.getByLabelText('Credential reference'), 'branch/lobby');
      await click('Save relay');
      await click('Copy serial number for Lobby');
      expect(await navigator.clipboard.readText()).toBe(uuid);
      await click('Add terminal');
      await user.type(screen.getByLabelText('Terminal name'), 'Gate');
      await user.type(screen.getByLabelText('Terminal serial number'), '001-A');
      await click('Save terminal');
      await click('Assign relay');
      await user.selectOptions(
        screen.getByRole('combobox', { name: 'Reverse relay (optional)' }),
        uuid,
      );
      await click('Save assignment');
      expect(await screen.findByText('Relay · Lobby')).toBeInTheDocument();
      expect(requests).toEqual([
        { name: 'Lobby', credentialReference: 'branch/lobby' },
        { name: 'Gate', terminalSerial: '001-A', reverseRelayId: null },
        { expectedVersion: 1, reverseRelayId: uuid },
      ]);
    });

    it.each([
      ['provisioning', ['Activate', 'Reject', 'Edit application']],
      ['active', ['Suspend']],
      ['suspended', ['Restore']],
      ['rejected', []],
      ['mystery', []],
    ])('shows the right actions for %s', async (status, labels) => {
      serve({ detail: buildPlatformTenantDetail({ status }) });
      renderAt(`/businesses/${id}`);
      await screen.findByText('Application');
      for (const label of ['Activate', 'Reject', 'Edit application', 'Suspend', 'Restore']) {
        const present = screen.queryByRole(label === 'Edit application' ? 'link' : 'button', {
          name: label,
        });
        expect(Boolean(present)).toBe(labels.includes(label));
      }
    });

    it('labels activity by the API actor kinds, not just "System"', async () => {
      const event = (eventId: string, actorKind: string, operatorId: string | null = null) => ({
        id: eventId,
        action: `tenant.${eventId}`,
        entityType: 'tenant',
        entityId: id,
        details: '{}',
        actorKind,
        actorEmployeeId: null,
        actorPlatformOperatorId: operatorId,
        occurredAt: '2026-12-12T05:36:00Z',
      });
      serve({
        operators: [{ id: ME_ID, name: 'Me Operator', email: null, status: 'active' }],
        detail: buildPlatformTenantDetail({
          recentAuditEvents: [
            event('op', 'platform_operator', ME_ID),
            event('emp', 'employee'),
            event('sys', 'system'),
          ],
        }),
      });
      renderAt(`/businesses/${id}`);
      // The label is a badge inside the <li>; the actor text sits in the same <li>.
      const row = (name: RegExp) => screen.getByText(name).closest('li');
      await screen.findByText(/Business op/);
      await waitFor(() =>
        expect(row(/Business op/)).toHaveTextContent('Repzin operator (Me Operator)'),
      );
      expect(row(/Business emp/)).toHaveTextContent('Owner/staff');
      expect(row(/Business sys/)).toHaveTextContent('System');
    });

    it('disables Activate when every owner invitation expired', async () => {
      serve({
        detail: buildPlatformTenantDetail({
          owners: [
            {
              id: 'o',
              name: 'Owner',
              email: 'o@example.com',
              phoneNumber: null,
              status: 'invited',
              workosUserId: null,
              invitationExpiresAt: '2020-01-01T00:00:00Z',
            },
          ],
        }),
      });
      renderAt(`/businesses/${id}`);
      expect(await screen.findByText(/invitation has expired/)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Activate' })).toBeDisabled();
    });

    it('activates and toasts', async () => {
      let body: unknown;
      serve();
      server.use(
        http.post('*/api/v1/platform/tenants/:id/activate', async ({ request }) => {
          body = await request.json();
          return HttpResponse.json({ tenantId: id, status: 'active', version: 2 });
        }),
      );
      renderAt(`/businesses/${id}`);
      await userEvent.click(await screen.findByRole('button', { name: 'Activate' }));
      const dialog = await screen.findByRole('dialog');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Activate' }));
      await waitFor(() => expect(toasts()).toContain('Test Gym activated'));
      expect(body).toEqual({ expectedVersion: 1 });
    });

    it('keeps the dialog open on tenant.owner_not_ready', async () => {
      serve();
      server.use(
        http.post('*/api/v1/platform/tenants/:id/activate', () =>
          problem('tenant.owner_not_ready', 409),
        ),
      );
      renderAt(`/businesses/${id}`);
      await userEvent.click(await screen.findByRole('button', { name: 'Activate' }));
      const dialog = await screen.findByRole('dialog');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Activate' }));
      await waitFor(() =>
        expect(
          within(screen.getByRole('dialog')).getByText(/accepted their invitation/),
        ).toBeInTheDocument(),
      );
    });

    it('closes on a version conflict, shows a banner and keeps the typed reason', async () => {
      const log = serve();
      server.use(
        http.post('*/api/v1/platform/tenants/:id/reject', () =>
          problem('resource.version_conflict', 409),
        ),
      );
      renderAt(`/businesses/${id}`);
      await userEvent.click(await screen.findByRole('button', { name: 'Reject' }));
      await userEvent.type(await screen.findByLabelText('Reason'), 'Incomplete documents');
      await userEvent.click(screen.getByRole('button', { name: 'Reject application' }));
      expect(await screen.findByText(/changed while you were looking/)).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).toBeNull();
      await waitFor(() =>
        expect(log.filter((l) => l.startsWith('detail')).length).toBeGreaterThan(1),
      );
      await userEvent.click(screen.getByRole('button', { name: 'Reject' }));
      expect(await screen.findByLabelText('Reason')).toHaveValue('Incomplete documents');
    });

    it('shows a 404 state', async () => {
      serve();
      server.use(
        http.get('*/api/v1/platform/tenants/:id', () => problem('resource.not_found', 404)),
      );
      renderAt(`/businesses/${id}`);
      expect(await screen.findByText("This business doesn't exist")).toBeInTheDocument();
    });

    it('has no axe violations, including the reject dialog', async () => {
      serve();
      const { container } = renderAt(`/businesses/${id}`);
      await screen.findByText('Application');
      await expectNoAxeViolations(container);
      await userEvent.click(screen.getByRole('button', { name: 'Reject' }));
      await expectNoAxeViolations(await screen.findByRole('dialog'));
    });
  });

  describe('edit application', () => {
    const id = '00000000-0000-4000-8000-000000000001';

    it('prefills the phone without a trunk 0 (the field shows a fixed +94)', async () => {
      serve({ detail: buildPlatformTenantDetail({ contactPhone: '+94764335496' }) });
      renderAt(`/businesses/${id}/edit`);
      const field = await screen.findByLabelText('Business phone (optional)');
      expect(field).toHaveValue('764335496');
    });

    it('sends the full body and opens the conflict dialog; Use mine resubmits with the new version', async () => {
      const bodies: Array<Record<string, unknown>> = [];
      let version = 1;
      serve();
      server.use(
        http.get('*/api/v1/platform/tenants/:id', () =>
          HttpResponse.json(
            buildPlatformTenantDetail({
              version,
              name: version > 1 ? 'Renamed By Other' : 'Test Gym',
            }),
          ),
        ),
        http.patch('*/api/v1/platform/tenants/:id', async ({ request }) => {
          bodies.push((await request.json()) as Record<string, unknown>);
          if (bodies.length === 1) {
            version = 2;
            return problem('resource.version_conflict', 409);
          }
          return HttpResponse.json(buildPlatformTenantDetail({ version: 3 }));
        }),
      );
      renderAt(`/businesses/${id}/edit`);
      const name = await screen.findByLabelText('Business name');
      await userEvent.clear(name);
      await userEvent.type(name, 'My Rename');
      await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
      expect(await screen.findByText('Someone else changed this')).toBeInTheDocument();
      expect(Object.keys(bodies[0] ?? {})).toHaveLength(11);
      await userEvent.click(screen.getByRole('button', { name: 'Use mine' }));
      await waitFor(() => expect(bodies).toHaveLength(2));
      expect(bodies[1]).toMatchObject({ expectedVersion: 2, tenantName: 'My Rename' });
    });
  });

  describe('create business', () => {
    async function fill() {
      await userEvent.type(await screen.findByLabelText('Business name'), 'Kandy Lift');
      await userEvent.type(screen.getByLabelText('Registration fee'), '2500');
      await userEvent.type(screen.getByLabelText('Owner name'), 'Nimal');
      await userEvent.type(screen.getByLabelText('Owner email'), 'nimal@example.com');
      await userEvent.type(screen.getByLabelText('Branch name'), 'Main');
    }

    it('goes to the detail on 201', async () => {
      serve();
      server.use(
        http.post('*/api/v1/platform/tenants', () =>
          HttpResponse.json(
            {
              tenantId: 'new-id',
              status: 'provisioning',
              ownerEmployeeId: 'e',
              sentByEmail: true,
              existingAccount: false,
            },
            { status: 201 },
          ),
        ),
      );
      const { router } = renderAt('/businesses/new');
      await fill();
      await userEvent.click(screen.getByRole('button', { name: 'Create business' }));
      await waitFor(() => expect(router.state.location.pathname).toBe('/businesses/new-id'));
      expect(toasts().join(' ')).toContain('Invitation sent');
    });

    it('on 503 invitation.not_sent goes to the list and does not resubmit', async () => {
      serve();
      let posts = 0;
      server.use(
        http.post('*/api/v1/platform/tenants', () => {
          posts++;
          return problem('invitation.not_sent', 503);
        }),
      );
      const { router } = renderAt('/businesses/new');
      await fill();
      await userEvent.click(screen.getByRole('button', { name: 'Create business' }));
      await waitFor(() => expect(router.state.location.pathname).toBe('/businesses'));
      expect(router.state.location.search).toBe('?status=provisioning');
      expect(posts).toBe(1);
      expect(toasts().join(' ')).toContain("invitation email couldn't be sent");
    });

    it('puts tenant.code_taken on the Business ID field', async () => {
      serve();
      server.use(http.post('*/api/v1/platform/tenants', () => problem('tenant.code_taken', 409)));
      renderAt('/businesses/new');
      await fill();
      await userEvent.click(screen.getByRole('button', { name: 'Create business' }));
      expect(
        await screen.findByText('That Business ID is taken. Try another.'),
      ).toBeInTheDocument();
    });
  });

  describe('operators', () => {
    it('shows Disable only for other active operators', async () => {
      serve({
        operators: [
          buildOperator({ id: ME_ID, name: 'Me Operator' }),
          buildOperator({ id: 'x1', name: 'Active Two' }),
          buildOperator({ id: 'x2', name: 'Invited One', status: 'invited' }),
          buildOperator({ id: 'x3', name: 'Gone', status: 'disabled' }),
        ],
      });
      renderAt('/operators');
      await screen.findByText('Active Two');
      expect(screen.getAllByRole('button', { name: 'Disable' })).toHaveLength(1);
    });

    it('shows the last-active message', async () => {
      serve({ operators: [buildOperator({ id: 'x1', name: 'Active Two' })] });
      server.use(
        http.post('*/api/v1/platform/operators/:id/disable', () =>
          problem('operator.last_active', 409),
        ),
      );
      renderAt('/operators');
      await userEvent.click(await screen.findByRole('button', { name: 'Disable' }));
      await userEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', { name: 'Disable' }),
      );
      await waitFor(() =>
        expect(screen.getByRole('dialog').textContent?.toLowerCase()).toContain('last'),
      );
    });

    it('warns when the invite email could not be sent', async () => {
      serve();
      server.use(
        http.post('*/api/v1/platform/operators', () => problem('invitation.not_sent', 503)),
      );
      renderAt('/operators');
      await userEvent.click(await screen.findByRole('button', { name: /Invite operator/ }));
      await userEvent.type(screen.getByLabelText('Name'), 'New Op');
      await userEvent.type(screen.getByLabelText('Work email'), 'new@example.com');
      await userEvent.click(screen.getByRole('button', { name: 'Send invite' }));
      await waitFor(() => expect(toasts().join(' ')).toContain("couldn't be sent"));
    });

    it('puts operator.already_exists on the email field', async () => {
      serve();
      server.use(
        http.post('*/api/v1/platform/operators', () => problem('operator.already_exists', 409)),
      );
      renderAt('/operators');
      await userEvent.click(await screen.findByRole('button', { name: /Invite operator/ }));
      await userEvent.type(screen.getByLabelText('Name'), 'New Op');
      await userEvent.type(screen.getByLabelText('Work email'), 'new@example.com');
      await userEvent.click(screen.getByRole('button', { name: 'Send invite' }));
      expect(
        await screen.findByText('An operator with this email already exists.'),
      ).toBeInTheDocument();
    });
  });

  describe('accept invite', () => {
    const invited = () =>
      server.use(
        http.get('*/api/v1/platform/me', () =>
          HttpResponse.json({
            workosUserId: 'user_1',
            email: 'op@example.com',
            emailVerified: true,
            operator: null,
            pendingInvitation: {
              operatorId: 'o',
              name: 'New Operator',
              expiresAt: '2099-01-01T00:00:00Z',
            },
          }),
        ),
      );

    it('accepts and goes home', async () => {
      invited();
      server.use(
        http.post('*/api/v1/platform/invitations/accept', () => {
          // After accepting, the server reports an active operator.
          server.use(
            http.get('*/api/v1/platform/me', () =>
              HttpResponse.json({
                workosUserId: 'user_1',
                email: 'op@example.com',
                emailVerified: true,
                operator: { id: ME_ID, name: 'New Operator', status: 'active' },
                pendingInvitation: null,
              }),
            ),
            http.get('*/api/v1/platform/tenants/counts', () => HttpResponse.json(COUNTS)),
            http.get('*/api/v1/platform/tenants', () => HttpResponse.json(paged([]))),
            http.get('*/api/v1/platform/operators', () => HttpResponse.json(paged([]))),
          );
          return new HttpResponse(null, { status: 204 });
        }),
      );
      const { router } = renderAt('/accept-invite');
      await userEvent.click(await screen.findByRole('button', { name: 'Accept invitation' }));
      await waitFor(() => expect(router.state.location.pathname).not.toBe('/accept-invite'));
    });

    it('shows the expired message', async () => {
      invited();
      server.use(
        http.post('*/api/v1/platform/invitations/accept', () => problem('invitation.expired', 409)),
      );
      renderAt('/accept-invite');
      await userEvent.click(await screen.findByRole('button', { name: 'Accept invitation' }));
      expect(await screen.findByText(/has expired/)).toBeInTheDocument();
    });
  });
});
