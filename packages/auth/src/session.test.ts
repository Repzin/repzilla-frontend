import { describe, expect, it } from 'vitest';
import type { Me, PlatformMe } from '@repzin/api';
import { buildMe, buildMeTenant } from '@repzin/test-utils';
import { deriveConsoleSession, derivePortalSession, portalHome } from './session';

const me = (o: Partial<Me> = {}): Me => buildMe(o) as unknown as Me;
const tenant = (o: object) => buildMeTenant(o as never) as unknown as Me['tenants'][number];
const inv = { employeeId: 'e', tenantId: 't', tenantName: 'N', isOwner: false, expiresAt: null };
const application = (status: 'provisioning' | 'rejected') =>
  ({ tenantId: 't', status, statusReason: null }) as Me['application'];

describe('portalHome', () => {
  const base = { tenants: [], pendingInvitations: [], application: null };
  const a = tenant({ tenantCode: 'alpha' });
  const b = tenant({ tenantCode: 'beta', tenantId: '2' });

  it.each([
    ['a new user', me(base), {}, '/welcome'],
    ['one active tenant', me({ ...base, tenants: [a] }), {}, '/b/alpha'],
    ['two tenants, no hint', me({ ...base, tenants: [a, b] }), {}, '/b'],
    [
      'two tenants, with a hint',
      me({ ...base, tenants: [a, b] }),
      { tenantCode: 'beta' },
      '/b/beta',
    ],
    [
      'a hint for a tenant they lost',
      me({ ...base, tenants: [a] }),
      { tenantCode: 'gone' },
      '/b/alpha',
    ],
    [
      'a suspended tenant',
      me({ ...base, tenants: [tenant({ tenantCode: 's', tenantStatus: 'suspended' })] }),
      {},
      '/b/s',
    ],
    [
      'a provisioning application',
      me({ ...base, application: application('provisioning') }),
      {},
      '/onboarding/status',
    ],
    [
      'a rejected application',
      me({ ...base, application: application('rejected') }),
      {},
      '/onboarding/status',
    ],
    [
      'a tenant and invitations',
      me({ ...base, tenants: [a], pendingInvitations: [inv] }),
      {},
      '/b/alpha',
    ],
    [
      'invitations and a rejected application',
      me({ ...base, pendingInvitations: [inv], application: application('rejected') }),
      {},
      '/welcome',
    ],
    ['only invitations', me({ ...base, pendingInvitations: [inv] }), {}, '/welcome'],
    [
      'a disabled employee',
      me({ ...base, tenants: [tenant({ employeeStatus: 'disabled' })] }),
      {},
      '/welcome',
    ],
  ])('%s', (_name, input, hint, expected) => {
    expect(portalHome(input, hint)).toBe(expected);
  });
});

describe('derivePortalSession', () => {
  const idle = { authLoading: false, signedIn: true, error: null, pending: false, retry: () => {} };
  it('covers every kind', () => {
    expect(derivePortalSession({ ...idle, authLoading: true, data: undefined }).kind).toBe(
      'loading',
    );
    expect(derivePortalSession({ ...idle, signedIn: false, data: undefined }).kind).toBe(
      'anonymous',
    );
    expect(derivePortalSession({ ...idle, pending: true, data: undefined }).kind).toBe('loading');
    expect(derivePortalSession({ ...idle, data: undefined, error: new Error('x') }).kind).toBe(
      'error',
    );
    expect(
      derivePortalSession({ ...idle, data: me({ emailVerified: false, email: 'a@example.com' }) }),
    ).toEqual({
      kind: 'unverified',
      email: 'a@example.com',
    });
    expect(derivePortalSession({ ...idle, data: me() }).kind).toBe('member');
  });
});

describe('deriveConsoleSession', () => {
  const idle = { authLoading: false, signedIn: true, error: null, pending: false, retry: () => {} };
  const pm = (o: Partial<PlatformMe>): PlatformMe => ({
    workosUserId: 'u',
    email: 'op@example.com',
    emailVerified: true,
    operator: null,
    pendingInvitation: null,
    ...o,
  });
  const op = (status: string) => ({ id: 'o1', name: 'Op', status }) as PlatformMe['operator'];

  it.each([
    ['unverified', pm({ emailVerified: false }), 'unverified'],
    ['an active operator', pm({ operator: op('active') }), 'operator'],
    ['a disabled operator', pm({ operator: op('disabled') }), 'not-operator'],
    ['a revoked operator', pm({ operator: op('revoked') }), 'not-operator'],
    [
      'an invited operator',
      pm({ pendingInvitation: { operatorId: 'o', name: 'N', expiresAt: null } }),
      'invited',
    ],
    ['nobody', pm({}), 'not-operator'],
  ])('%s', (_name, data, kind) => {
    expect(deriveConsoleSession({ ...idle, data }).kind).toBe(kind);
  });

  it('keeps the reason for a not-operator', () => {
    expect(deriveConsoleSession({ ...idle, data: pm({ operator: op('revoked') }) })).toEqual({
      kind: 'not-operator',
      reason: 'revoked',
    });
    expect(deriveConsoleSession({ ...idle, data: pm({}) })).toEqual({
      kind: 'not-operator',
      reason: 'none',
    });
  });
});
