import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, Link, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { createQueryClient } from '@repzin/api';
import {
  buildEmployee,
  buildGym,
  buildProblem,
  configureTestApiClient,
  expectNoAxeViolations,
  server,
} from '@repzin/test-utils';
import { useToastStore } from '@repzin/ui';
import { BusinessAdminContext, type BusinessAdminContextValue } from './context';
import { BranchesPage } from './branches/branches-page';
import { BranchPage } from './branches/branch-page';
import { MonthlyPackagesPage } from './packages/monthly-packages-page';
import { SettingsPage } from './settings/settings-page';
import { StaffListPage } from './staff/staff-list-page';
import { StaffMemberPage } from './staff/staff-member-page';

const TENANT = '00000000-0000-4000-8000-000000000001';
const GYM_A = '00000000-0000-4000-8000-0000000000a1';
const GYM_B = '00000000-0000-4000-8000-0000000000b1';
const SELF = '00000000-0000-4000-8000-0000000000e0';

const profile = (over = {}) => ({
  id: TENANT,
  tenantCode: 'test-gym',
  name: 'Test Gym',
  contactEmail: null,
  contactPhone: null,
  registrationFeeAmount: 1500,
  status: 'active',
  version: 3,
  ...over,
});
const problem = (code: string, status: number) =>
  HttpResponse.json(buildProblem(code, status), {
    status,
    headers: { 'content-type': 'application/problem+json' },
  });
const paged = <T,>(items: T[]) => ({ items, page: 1, pageSize: 25, total: items.length });

function renderScreen(
  element: React.ReactNode,
  { path = '/x', ctx = {} }: { path?: string; ctx?: Partial<BusinessAdminContextValue> } = {},
) {
  const value: BusinessAdminContextValue = {
    tenantId: TENANT,
    actor: 'owner',
    canWrite: true,
    selfEmployeeId: SELF,
    path: (sub) => `/${sub}`,
    ...ctx,
  };
  const router = createMemoryRouter(
    [
      {
        path: '/x',
        element: (
          <>
            <Link to="/away">Away</Link>
            {element}
          </>
        ),
      },
      { path: '/branches', element },
      { path: '/branches/:gymId', element },
      { path: '/staff', element },
      { path: '/staff/:id', element },
      { path: '/away', element: <p>Away page</p> },
    ],
    { initialEntries: [path] },
  );
  const queryClient = createQueryClient();
  render(
    <QueryClientProvider client={queryClient}>
      <BusinessAdminContext.Provider value={value}>
        <main>
          <RouterProvider router={router} />
        </main>
      </BusinessAdminContext.Provider>
    </QueryClientProvider>,
  );
  return { router };
}

beforeEach(() => {
  configureTestApiClient();
  useToastStore.setState({ toasts: [] });
});

describe('MonthlyPackagesPage', () => {
  it('creates and edits a package with its name, duration, price and included members', async () => {
    const path = `*/api/v1/tenants/${TENANT}/packages`;
    let packages: {
      id: string;
      name: string;
      maxMembers: number;
      months: number;
      price: number;
      version: number;
    }[] = [];
    let sentEdit: unknown;
    server.use(
      http.get(path, () => HttpResponse.json(packages)),
      http.post(path, async ({ request }) => {
        const values = (await request.json()) as {
          name: string;
          maxMembers: number;
          months: number;
          price: number;
        };
        const item = { id: 'one', ...values, version: 1 };
        packages = [item];
        return HttpResponse.json(item, { status: 201 });
      }),
      http.patch(`${path}/one`, async ({ request }) => {
        sentEdit = await request.json();
        const { name, maxMembers, months, price } = sentEdit as {
          name: string;
          maxMembers: number;
          months: number;
          price: number;
        };
        const item = { id: 'one', name, maxMembers, months, price, version: 2 };
        packages = [item];
        return HttpResponse.json(item);
      }),
    );

    renderScreen(<MonthlyPackagesPage />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Add package' }));
    let dialog = within(screen.getByRole('dialog', { name: 'Add package' }));
    await user.type(dialog.getByLabelText('Package name'), 'Starter');
    await user.type(dialog.getByLabelText('Duration in months'), '1');
    expect(dialog.getByLabelText('Included members')).toHaveValue(1);
    await user.type(dialog.getByLabelText('Price'), '4000');
    await user.click(dialog.getByRole('button', { name: 'Add package' }));
    expect(await screen.findByText('1 month · LKR 4,000.00 · 1 member')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /edit 1 month package/i }));

    dialog = within(screen.getByRole('dialog', { name: 'Edit package' }));
    expect(dialog.getByLabelText('Package name')).toHaveValue('Starter');
    await user.clear(dialog.getByLabelText('Package name'));
    await user.type(dialog.getByLabelText('Package name'), 'Quarterly');
    await user.clear(dialog.getByLabelText('Duration in months'));
    await user.type(dialog.getByLabelText('Duration in months'), '3');
    await user.clear(dialog.getByLabelText('Included members'));
    await user.type(dialog.getByLabelText('Included members'), '2');
    await user.clear(dialog.getByLabelText('Price'));
    await user.type(dialog.getByLabelText('Price'), '10,000');
    await user.click(dialog.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('3 months · LKR 10,000.00 · 2 members')).toBeInTheDocument();
    expect(screen.getByText('Quarterly')).toBeInTheDocument();
    expect(sentEdit).toEqual({
      name: 'Quarterly',
      maxMembers: 2,
      months: 3,
      price: 10000,
      expectedVersion: 1,
    });
  });
});

describe('SettingsPage', () => {
  it('saves a dirty form with every key and the loaded version', async () => {
    let body: Record<string, unknown> = {};
    server.use(
      http.get('*/api/v1/tenants/:id', () => HttpResponse.json(profile())),
      http.patch('*/api/v1/tenants/:id', async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json(profile({ name: 'Renamed', version: 4 }));
      }),
    );
    renderScreen(<SettingsPage />);
    const user = userEvent.setup();
    const name = await screen.findByLabelText('Business name');
    const save = screen.getByRole('button', { name: 'Save changes' });
    expect(save).toBeDisabled();
    await user.clear(name);
    await user.type(name, 'Renamed');
    await user.click(save);
    await waitFor(() => expect(body.name).toBe('Renamed'));
    expect(body).toEqual({
      expectedVersion: 3,
      name: 'Renamed',
      contactEmail: null,
      contactPhone: null,
      registrationFeeAmount: 1500,
    });
  });

  it('shows the conflict dialog and retries with the fresh version on Use mine', async () => {
    const versions: number[] = [];
    let first = true;
    server.use(
      http.get('*/api/v1/tenants/:id', () =>
        HttpResponse.json(first ? profile() : profile({ name: 'Theirs', version: 9 })),
      ),
      http.patch('*/api/v1/tenants/:id', async ({ request }) => {
        versions.push(((await request.json()) as { expectedVersion: number }).expectedVersion);
        if (first) {
          first = false;
          return problem('resource.version_conflict', 409);
        }
        return HttpResponse.json(profile({ version: 10 }));
      }),
    );
    renderScreen(<SettingsPage />);
    const user = userEvent.setup();
    const name = await screen.findByLabelText('Business name');
    await user.clear(name);
    await user.type(name, 'Mine');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    const dialog = await screen.findByRole('dialog', { name: 'Someone else changed this' });
    expect(within(dialog).getByText(/Yours: Mine/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Saved: Theirs/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Use mine' }));
    await waitFor(() => expect(versions).toEqual([3, 9]));
  });

  it('is read-only when the business cannot be written to', async () => {
    server.use(http.get('*/api/v1/tenants/:id', () => HttpResponse.json(profile())));
    renderScreen(<SettingsPage />, { ctx: { canWrite: false } });
    expect(await screen.findByText(/suspended/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument();
  });

  it('asks before leaving with unsaved changes', async () => {
    server.use(http.get('*/api/v1/tenants/:id', () => HttpResponse.json(profile())));
    renderScreen(<SettingsPage />);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Business name'), 'x');
    await user.click(screen.getByRole('link', { name: 'Away' }));
    expect(await screen.findByRole('dialog', { name: 'Discard changes?' })).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    server.use(http.get('*/api/v1/tenants/:id', () => HttpResponse.json(profile())));
    renderScreen(<SettingsPage />);
    await screen.findByLabelText('Business name');
    await expectNoAxeViolations(document.body);
  });
});

describe('BranchesPage', () => {
  const gyms = [
    buildGym({ id: GYM_A, gymCode: 'kandy', gymName: 'Kandy City' }),
    buildGym({ id: GYM_B, gymCode: 'galle', gymName: 'Galle', status: 'inactive' }),
  ];

  it('creates a branch and reports a taken code on the field', async () => {
    let posted: Record<string, unknown> = {};
    server.use(
      http.get('*/api/v1/tenants/:id/gyms', () => HttpResponse.json(gyms)),
      http.post('*/api/v1/tenants/:id/gyms', async ({ request }) => {
        posted = (await request.json()) as Record<string, unknown>;
        return problem('gym.code_taken', 409);
      }),
    );
    renderScreen(<BranchesPage />);
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Add branch' }));
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Branch name'), 'Colombo Fort');
    await user.click(within(dialog).getByRole('button', { name: 'Add branch' }));
    expect(await within(dialog).findByText(/code is taken/i)).toBeInTheDocument();
    expect(posted).toEqual({
      gymCode: 'colombo-fort',
      gymName: 'Colombo Fort',
      address: null,
      phoneNumber: null,
    });
  });

  it('links each branch to its own page', async () => {
    server.use(http.get('*/api/v1/tenants/:id/gyms', () => HttpResponse.json(gyms)));
    renderScreen(<BranchesPage />);
    await screen.findAllByText('Kandy City');
    expect(screen.getAllByRole('link', { name: 'Manage Kandy City' })[0]).toHaveAttribute(
      'href',
      `/branches/${GYM_A}`,
    );
  });

  it('shows a branch with its staff, and will not deactivate the only active branch', async () => {
    server.use(
      http.get('*/api/v1/tenants/:id/gyms', () => HttpResponse.json(gyms)),
      http.get('*/api/v1/tenants/:id/employees', ({ request }) => {
        expect(new URL(request.url).searchParams.get('gymId')).toBe(GYM_A);
        return HttpResponse.json(paged([buildEmployee({ name: 'Nimal Perera' })]));
      }),
    );
    renderScreen(<BranchPage />, { path: `/branches/${GYM_A}` });
    expect(await screen.findByRole('heading', { name: /Kandy City/ })).toBeInTheDocument();
    expect(await screen.findByText('Nimal Perera')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Deactivate branch' })).toBeDisabled();
  });

  it('says so when the branch does not exist', async () => {
    server.use(http.get('*/api/v1/tenants/:id/gyms', () => HttpResponse.json(gyms)));
    renderScreen(<BranchPage />, { path: '/branches/nope' });
    expect(await screen.findByText("We couldn't find this branch")).toBeInTheDocument();
  });

  it('hides write controls when read-only', async () => {
    server.use(http.get('*/api/v1/tenants/:id/gyms', () => HttpResponse.json(gyms)));
    renderScreen(<BranchesPage />, { ctx: { canWrite: false } });
    await screen.findAllByText('Kandy City');
    expect(screen.queryByRole('button', { name: 'Add branch' })).not.toBeInTheDocument();
  });
});

describe('StaffListPage', () => {
  it('sends the URL filters to the server and does not filter locally', async () => {
    const seen: URLSearchParams[] = [];
    server.use(
      http.get('*/api/v1/tenants/:id/gyms', () => HttpResponse.json([buildGym({ id: GYM_A })])),
      http.get('*/api/v1/tenants/:id/employees', ({ request }) => {
        seen.push(new URL(request.url).searchParams);
        // Deliberately ignores the filter: the screen must show exactly what the server returned.
        return HttpResponse.json(paged([buildEmployee({ name: 'Server Chose Me' })]));
      }),
    );
    renderScreen(<StaffListPage />, {
      path: `/staff?q=sam&status=invited&gymId=${GYM_A}&page=2`,
    });
    expect(await screen.findAllByText('Server Chose Me')).not.toHaveLength(0);
    const params = seen[0]!;
    expect(params.get('q')).toBe('sam');
    expect(params.get('status')).toBe('invited');
    expect(params.get('gymId')).toBe(GYM_A);
    expect(params.get('page')).toBe('2');
  });

  it('puts typed search text in the URL after the debounce, once', async () => {
    const seen: (string | null)[] = [];
    server.use(
      http.get('*/api/v1/tenants/:id/gyms', () => HttpResponse.json([])),
      http.get('*/api/v1/tenants/:id/employees', ({ request }) => {
        seen.push(new URL(request.url).searchParams.get('q'));
        return HttpResponse.json(paged([]));
      }),
    );
    renderScreen(<StaffListPage />, { path: '/staff' });
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Search staff'), 'ann');
    await waitFor(() => expect(seen).toContain('ann'));
    expect(seen.filter((q) => q === 'ann')).toHaveLength(1);
  });

  it('ignores garbage in the URL', async () => {
    const seen: URLSearchParams[] = [];
    server.use(
      http.get('*/api/v1/tenants/:id/gyms', () => HttpResponse.json([])),
      http.get('*/api/v1/tenants/:id/employees', ({ request }) => {
        seen.push(new URL(request.url).searchParams);
        return HttpResponse.json(paged([]));
      }),
    );
    renderScreen(<StaffListPage />, { path: '/staff?status=nonsense&gymId=nope&page=-4' });
    await screen.findByText('No staff yet');
    expect(seen[0]!.get('status')).toBeNull();
    expect(seen[0]!.get('gymId')).toBeNull();
    expect(seen[0]!.get('page')).toBe('1');
  });

  it('on 503 invitation.not_sent keeps the person and never resubmits', async () => {
    let posts = 0;
    server.use(
      http.get('*/api/v1/tenants/:id/gyms', () => HttpResponse.json([buildGym({ id: GYM_A })])),
      http.get('*/api/v1/tenants/:id/employees', () => HttpResponse.json(paged([]))),
      http.post('*/api/v1/tenants/:id/employees', () => {
        posts += 1;
        return problem('invitation.not_sent', 503);
      }),
    );
    renderScreen(<StaffListPage />, { path: '/staff' });
    const user = userEvent.setup();
    await user.click((await screen.findAllByRole('button', { name: 'Invite staff' }))[0]!);
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText('Name'), 'Sam Silva');
    await user.type(within(dialog).getByLabelText('Email'), 'sam@example.com');
    await user.click(within(dialog).getByRole('radio', { name: 'Manager' }));
    await user.click(within(dialog).getByRole('button', { name: 'Send invitation' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(posts).toBe(1);
  });
});

describe('StaffMemberPage', () => {
  const person = buildEmployee({ id: 'p1', status: 'invited', version: 5 });

  it('shows a not-found state on 404', async () => {
    server.use(
      http.get('*/api/v1/tenants/:id/employees/:eid', () => problem('resource.not_found', 404)),
    );
    renderScreen(<StaffMemberPage employeeId="missing" />, { path: '/staff/missing' });
    expect(await screen.findByText(/couldn't find this person/i)).toBeInTheDocument();
  });

  it('hides the access editor and Disable for yourself', async () => {
    server.use(
      http.get('*/api/v1/tenants/:id/gyms', () => HttpResponse.json([buildGym({ id: GYM_A })])),
      http.get('*/api/v1/tenants/:id/employees/:eid', () =>
        HttpResponse.json(buildEmployee({ id: SELF, status: 'active', isOwner: true })),
      ),
    );
    renderScreen(<StaffMemberPage employeeId={SELF} />, { path: `/staff/${SELF}` });
    expect(await screen.findByText(/can't change your own access/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Disable' })).not.toBeInTheDocument();
  });

  it('offers resend and revoke for an invited person', async () => {
    let resent = 0;
    server.use(
      http.get('*/api/v1/tenants/:id/gyms', () => HttpResponse.json([buildGym({ id: GYM_A })])),
      http.get('*/api/v1/tenants/:id/employees/:eid', () => HttpResponse.json(person)),
      http.post('*/api/v1/tenants/:id/employees/:eid/resend-invite', () => {
        resent += 1;
        return HttpResponse.json({ ...person, version: 6 });
      }),
    );
    renderScreen(<StaffMemberPage employeeId="p1" />, { path: '/staff/p1' });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Resend invite' }));
    await waitFor(() => expect(resent).toBe(1));
    expect(screen.getByRole('button', { name: 'Revoke invite' })).toBeInTheDocument();
  });

  it('shows the last-owner message when the server refuses', async () => {
    server.use(
      http.get('*/api/v1/tenants/:id/gyms', () => HttpResponse.json([buildGym({ id: GYM_A })])),
      http.get('*/api/v1/tenants/:id/employees/:eid', () =>
        HttpResponse.json(buildEmployee({ id: 'o2', status: 'active', isOwner: true })),
      ),
      http.post('*/api/v1/tenants/:id/employees/:eid/disable', () =>
        problem('employee.last_owner', 409),
      ),
    );
    renderScreen(<StaffMemberPage employeeId="o2" />, { path: '/staff/o2' });
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Disable' }));
    await user.click(await screen.findByRole('button', { name: 'Disable', hidden: false }));
    expect(await screen.findByText(/last owner/i)).toBeInTheDocument();
  });
});

describe('support mode', () => {
  it('retries a write once with the new reason after support.reason_required', async () => {
    const reasons: Array<string | null> = [];
    let current = 'First reason';
    configureTestApiClient({ getSupportReason: () => current });
    server.use(
      http.get('*/api/v1/tenants/:id', () => HttpResponse.json(profile())),
      http.patch('*/api/v1/tenants/:id', ({ request }) => {
        reasons.push(request.headers.get('x-support-reason'));
        return reasons.length === 1
          ? problem('support.reason_required', 400)
          : HttpResponse.json(profile({ version: 4 }));
      }),
    );
    renderScreen(<SettingsPage />, {
      ctx: {
        actor: 'support',
        selfEmployeeId: null,
        requestSupportReason: async () => {
          current = 'Second reason';
          return true;
        },
      },
    });
    const user = userEvent.setup();
    const name = await screen.findByLabelText('Business name');
    await user.type(name, '!');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(reasons).toEqual(['First reason', 'Second reason']));
  });

  it('sends the reason header on writes only, never on reads', async () => {
    const reads: Array<string | null> = [];
    configureTestApiClient({ getSupportReason: () => 'Checking things' });
    server.use(
      http.get('*/api/v1/tenants/:id', ({ request }) => {
        reads.push(request.headers.get('x-support-reason'));
        return HttpResponse.json(profile());
      }),
    );
    renderScreen(<SettingsPage />, { ctx: { actor: 'support', selfEmployeeId: null } });
    await screen.findByLabelText('Business name');
    expect(reads).toEqual([null]);
  });
});

describe('invite dialog', () => {
  it('shows the role message together with field errors on the first submit', async () => {
    server.use(
      http.get('*/api/v1/tenants/:id/gyms', () => HttpResponse.json([buildGym({ id: GYM_A })])),
      http.get('*/api/v1/tenants/:id/employees', () => HttpResponse.json(paged([]))),
    );
    renderScreen(<StaffListPage />, { path: '/staff' });
    const user = userEvent.setup();
    await user.click((await screen.findAllByRole('button', { name: 'Invite staff' }))[0]!);
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Send invitation' }));
    expect(await within(dialog).findByText('Enter a name')).toBeInTheDocument();
    expect(within(dialog).getByText(/Choose a role at one branch/)).toBeInTheDocument();
  });
});
