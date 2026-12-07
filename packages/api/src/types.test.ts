import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  type Paged,
  type PlatformTenantListItemDto,
  asAuditActorKind,
  asEmployeeStatus,
  asGymRole,
  asGymStatus,
  asOperatorStatus,
  asTenantOrigin,
  asTenantStatus,
} from './types';

describe('API types and status unions', () => {
  it('parses known values and falls back to unknown', () => {
    expect(asTenantStatus('active')).toBe('active');
    expect(asTenantStatus('archived')).toBe('unknown');

    expect(asTenantOrigin('self_signup')).toBe('self_signup');
    expect(asTenantOrigin('other')).toBe('unknown');

    expect(asGymStatus('inactive')).toBe('inactive');
    expect(asGymStatus('closed')).toBe('unknown');

    expect(asGymRole('manager')).toBe('manager');
    expect(asGymRole('owner')).toBe('unknown');

    expect(asEmployeeStatus('expired')).toBe('expired');
    expect(asEmployeeStatus('deleted')).toBe('unknown');

    expect(asOperatorStatus('expired')).toBe('expired');
    expect(asOperatorStatus('retired')).toBe('unknown');

    expect(asAuditActorKind('platform_operator')).toBe('platform_operator');
    expect(asAuditActorKind('bot')).toBe('unknown');
  });

  it('keeps numeric fields as numbers at compile time (B-23)', () => {
    expectTypeOf<PlatformTenantListItemDto['version']>().toEqualTypeOf<number>();
    expectTypeOf<Paged<unknown>['total']>().toEqualTypeOf<number>();
  });
});
