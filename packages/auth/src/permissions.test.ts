import { describe, expect, it } from 'vitest';
import type { MeTenant } from '@repzin/api';
import { buildMeTenant as build } from '@repzin/test-utils';
import { can, canInGym } from './permissions';

const buildMeTenant = (o: object) => build(o as never) as unknown as MeTenant;
const gym = (gymId: string, role: 'manager' | 'receptionist' | null) => ({
  gymId,
  gymCode: gymId,
  gymName: gymId,
  gymStatus: 'active' as const,
  role,
});

describe('permissions', () => {
  it('lets an owner do everything', () => {
    const owner = buildMeTenant({ isOwner: true, permissions: [] });
    expect(can(owner, 'staff.manage')).toBe(true);
    expect(canInGym(owner, 'any', 'gyms.manage')).toBe(true);
  });

  it('stops a manager from managing staff', () => {
    const manager = buildMeTenant({ isOwner: false, permissions: ['members.read'] });
    expect(can(manager, 'staff.manage')).toBe(false);
    expect(can(manager, 'members.read')).toBe(true);
  });

  it('grants a receptionist nothing in another branch', () => {
    const t = buildMeTenant({
      isOwner: false,
      permissions: [],
      gyms: [gym('a', 'receptionist'), gym('b', null)],
    });
    expect(canInGym(t, 'a', 'members.read')).toBe(true);
    expect(canInGym(t, 'a', 'reports.financial')).toBe(false);
    expect(canInGym(t, 'b', 'members.read')).toBe(false);
    expect(canInGym(t, 'missing', 'members.read')).toBe(false);
  });

  it('grants nothing to an inactive employee', () => {
    const disabled = buildMeTenant({ isOwner: true, employeeStatus: 'disabled' });
    expect(can(disabled, 'staff.manage')).toBe(false);
  });
});
