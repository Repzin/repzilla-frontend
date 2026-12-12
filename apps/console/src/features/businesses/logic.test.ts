import { describe, expect, it } from 'vitest';
import { toCreateTenantBody, toEditApplicationBody, type BusinessFormValues } from './bodies';
import { buildParams, parseOperatorParams, parseTenantParams } from '../../shared/list-params';
import { actionsFor, isReadyToActivate } from './readiness';

const form: BusinessFormValues = {
  tenantName: ' Kandy Lift ',
  tenantCode: 'kandy-lift',
  contactPhone: '',
  contactEmail: '',
  registrationFeeAmount: '2,500',
  ownerName: 'Nimal',
  ownerEmail: 'nimal@example.com',
  ownerPhone: '077 123 4567',
  gymName: 'Main',
  gymCode: 'main',
  gymAddress: '',
  gymPhone: '',
  activateNow: 'now',
};

describe('body builders', () => {
  it('edit body has every key and expectedVersion', () => {
    const body = toEditApplicationBody(form, { version: 7 });
    expect(Object.keys(body).sort()).toEqual(
      [
        'contactEmail',
        'contactPhone',
        'expectedVersion',
        'gymAddress',
        'gymName',
        'gymPhone',
        'ownerName',
        'ownerPhone',
        'registrationFeeAmount',
        'tenantCode',
        'tenantName',
      ].sort(),
    );
    expect(body).toMatchObject({
      expectedVersion: 7,
      tenantName: 'Kandy Lift',
      contactEmail: null,
      ownerPhone: '+94771234567',
      registrationFeeAmount: 2500,
    });
  });

  it('create body has every key', () => {
    const body = toCreateTenantBody(form);
    expect(Object.keys(body).sort()).toEqual(
      [
        'activateNow',
        'contactEmail',
        'contactPhone',
        'gymAddress',
        'gymCode',
        'gymName',
        'gymPhone',
        'ownerEmail',
        'ownerName',
        'ownerPhone',
        'registrationFeeAmount',
        'tenantCode',
        'tenantName',
      ].sort(),
    );
    expect(body.activateNow).toBe(true);
    expect(body.gymAddress).toBeNull();
  });
});

describe('isReadyToActivate', () => {
  const now = new Date('2026-12-11T00:00:00Z');
  const owner = (status: string, invitationExpiresAt: string | null = null) => ({
    status,
    invitationExpiresAt,
  });
  it.each([
    ['active owner', [owner('active')], 'ready'],
    ['invited, unexpired', [owner('invited', '2026-12-20T00:00:00Z')], 'invited'],
    ['invited, expired', [owner('invited', '2026-12-01T00:00:00Z')], 'not-ready'],
    ['invited, null expiry', [owner('invited', null)], 'invited'],
    ['revoked only', [owner('revoked')], 'not-ready'],
    ['disabled only', [owner('disabled')], 'not-ready'],
    ['no owners', [], 'not-ready'],
    ['one ready of two', [owner('revoked'), owner('invited', null)], 'invited'],
  ])('%s', (_n, owners, expected) => {
    expect(isReadyToActivate(owners, now)).toBe(expected);
  });
});

describe('actionsFor', () => {
  it.each([
    ['provisioning', ['activate', 'reject', 'edit']],
    ['active', ['suspend']],
    ['suspended', ['restore']],
    ['rejected', []],
    ['unknown', []],
  ])('%s', (status, actions) => expect(actionsFor(status)).toEqual(actions));
});

describe('list params', () => {
  it('falls back on invalid values', () => {
    expect(parseTenantParams(new URLSearchParams('status=bogus&page=-3'))).toEqual({
      status: undefined,
      q: undefined,
      page: 1,
    });
  });
  it('cuts q to 100 characters', () => {
    const q = parseTenantParams(new URLSearchParams({ q: 'x'.repeat(150) })).q;
    expect(q).toHaveLength(100);
  });
  it('parses operator statuses', () => {
    expect(parseOperatorParams(new URLSearchParams('status=invited&page=2'))).toMatchObject({
      status: 'invited',
      page: 2,
    });
  });
  it('builds without defaults', () => {
    expect(buildParams({ status: 'active', q: '', page: 1 }).toString()).toBe('status=active');
    expect(buildParams({ q: 'a%b', page: 3 }).toString()).toBe('q=a%25b&page=3');
  });
});
