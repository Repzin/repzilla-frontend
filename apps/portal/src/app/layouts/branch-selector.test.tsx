import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { meSchema, type MeTenant } from '@repzin/api';
import { buildMe, buildMeTenant } from '@repzin/test-utils';
import { TenantContext } from '../guards/tenant-context';
import { useBranchScope } from '../guards/branch-scope';
import { BranchSelector } from './branch-selector';

const gyms = [
  { gymId: 'a', gymCode: 'a', gymName: 'Branch A', gymStatus: 'active', role: 'manager' },
  { gymId: 'b', gymCode: 'b', gymName: 'Branch B', gymStatus: 'inactive', role: 'receptionist' },
];

function tenant(overrides: Parameters<typeof buildMeTenant>[0] = {}): MeTenant {
  return meSchema.parse(buildMe({ tenants: [buildMeTenant({ gyms, ...overrides })] })).tenants[0]!;
}

function Scope() {
  const { branch, branches } = useBranchScope();
  return (
    <>
      <BranchSelector />
      <output data-testid="scope">{branch?.gymId ?? branches.map((g) => g.gymId).join(',')}</output>
    </>
  );
}

function setup(current = tenant(), path = '/?filter=kept') {
  const router = createMemoryRouter([{ path: '/', element: <Scope /> }], {
    initialEntries: [path],
  });
  const ui = (value: MeTenant) => (
    <TenantContext.Provider value={value}>
      <RouterProvider router={router} />
    </TenantContext.Provider>
  );
  const view = render(ui(current));
  return { router, update: (value: MeTenant) => view.rerender(ui(value)) };
}

describe('branch scope', () => {
  it('defaults to all authorized branches and retains inactive branches for history', () => {
    setup();
    expect(screen.getByRole('combobox', { name: 'Branch view' })).toHaveValue('');
    expect(screen.getByRole('option', { name: 'Branch B (inactive)' })).toBeInTheDocument();
    expect(screen.getByTestId('scope')).toHaveTextContent('a,b');
  });

  it('selects a branch and returns to all branches without losing unrelated query parameters', async () => {
    const { router } = setup();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'a' } });
    await waitFor(() => expect(router.state.location.search).toBe('?filter=kept&branch=a'));
    expect(screen.getByTestId('scope')).toHaveTextContent(/^a$/);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '' } });
    await waitFor(() => expect(router.state.location.search).toBe('?filter=kept'));
    expect(screen.getByTestId('scope')).toHaveTextContent('a,b');
  });

  it('restores a valid selection from a shared or refreshed URL', () => {
    setup(tenant(), '/?branch=b');
    expect(screen.getByRole('combobox')).toHaveValue('b');
    expect(screen.getByTestId('scope')).toHaveTextContent(/^b$/);
  });

  it('restores the scope with browser back and forward', async () => {
    const { router } = setup();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'a' } });
    await waitFor(() => expect(screen.getByRole('combobox')).toHaveValue('a'));
    await router.navigate(-1);
    await waitFor(() => expect(screen.getByRole('combobox')).toHaveValue(''));
    await router.navigate(1);
    await waitFor(() => expect(screen.getByRole('combobox')).toHaveValue('a'));
  });

  it.each(['foreign-branch', 'deleted-branch', ''])(
    'removes an unavailable URL selection: %s',
    async (id) => {
      const { router } = setup(tenant(), `/?filter=kept&branch=${id}`);
      await waitFor(() => expect(router.state.location.search).toBe('?filter=kept'));
      expect(screen.getByTestId('scope')).toHaveTextContent('a,b');
    },
  );

  it('restricts staff to assigned recognized roles, even if extra branches appear in data', () => {
    setup(tenant({ isOwner: false, gyms: [gyms[0]!, { ...gyms[1]!, role: null }] }));
    expect(screen.queryByRole('option', { name: /Branch B/ })).not.toBeInTheDocument();
    expect(screen.getByTestId('scope')).toHaveTextContent(/^a$/);
  });

  it('clears a selection when access is revoked or the business changes', async () => {
    const { router, update } = setup(tenant(), '/?branch=a');
    update(tenant({ tenantId: 'other', tenantCode: 'other', gyms: [gyms[1]!] }));
    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(screen.getByTestId('scope')).toHaveTextContent(/^b$/);
  });

  it('drops a selected branch after its assignment is revoked in the same business', async () => {
    const { router, update } = setup(tenant({ isOwner: false }), '/?branch=a');
    update(tenant({ isOwner: false, gyms: [gyms[1]!] }));
    await waitFor(() => expect(router.state.location.search).toBe(''));
    expect(screen.queryByRole('option', { name: 'Branch A' })).not.toBeInTheDocument();
  });

  it.each([
    tenant({ gyms: [] }),
    tenant({ employeeStatus: 'disabled' }),
    tenant({ isOwner: false, gyms: [{ ...gyms[0]!, role: 'unknown' }] }),
  ])('disables the selector when there are no authorized branches', (current) => {
    setup(current);
    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(screen.getByRole('option', { name: 'No accessible branches' })).toBeInTheDocument();
    expect(screen.getByTestId('scope')).toBeEmptyDOMElement();
  });
});
