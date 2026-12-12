import { describe, expect, it } from 'vitest';
import {
  accessIssue,
  assignmentsToRoles,
  gymToForm,
  profileToForm,
  toAccessBody,
  toGymCreateBody,
  toGymPatchBody,
  toInviteBody,
  toTenantPatchBody,
} from './bodies';

const GYM_A = '00000000-0000-4000-8000-00000000000a';
const GYM_B = '00000000-0000-4000-8000-00000000000b';

describe('body builders send every key', () => {
  it('tenant patch', () => {
    const body = toTenantPatchBody(
      { name: ' Kandy ', contactEmail: '', contactPhone: '', registrationFeeAmount: '1,500' },
      7,
    );
    expect(Object.keys(body).sort()).toEqual(
      ['contactEmail', 'contactPhone', 'expectedVersion', 'name', 'registrationFeeAmount'].sort(),
    );
    expect(body).toEqual({
      expectedVersion: 7,
      name: 'Kandy',
      contactEmail: null,
      contactPhone: null,
      registrationFeeAmount: 1500,
    });
  });

  it('tenant patch converts the phone to E.164 and rejects a bad fee', () => {
    const base = { name: 'K', contactEmail: 'a@b.lk', registrationFeeAmount: '0' };
    expect(toTenantPatchBody({ ...base, contactPhone: '77 123 4567' }, 1).contactPhone).toBe(
      '+94771234567',
    );
    expect(() =>
      toTenantPatchBody({ ...base, contactPhone: '', registrationFeeAmount: 'x' }, 1),
    ).toThrow();
  });

  it('gym create and patch', () => {
    const v = { gymCode: ' hq ', gymName: ' Main ', address: '', phoneNumber: '0771234567' };
    expect(toGymCreateBody(v)).toEqual({
      gymCode: 'hq',
      gymName: 'Main',
      address: null,
      phoneNumber: '+94771234567',
    });
    expect(Object.keys(toGymPatchBody(v, 3)).sort()).toEqual(
      ['address', 'expectedVersion', 'gymName', 'phoneNumber'].sort(),
    );
  });

  it('invite and access', () => {
    const invite = toInviteBody({
      name: 'Sam',
      email: ' sam@example.com ',
      phoneNumber: '',
      isOwner: false,
      roles: { [GYM_A]: 'manager', [GYM_B]: 'none' },
    });
    expect(Object.keys(invite).sort()).toEqual(
      ['email', 'gymAssignments', 'isOwner', 'name', 'phoneNumber'].sort(),
    );
    expect(invite).toMatchObject({
      email: 'sam@example.com',
      phoneNumber: null,
      gymAssignments: [{ gymId: GYM_A, role: 'manager' }],
    });
    const access = toAccessBody({ isOwner: false, roles: { [GYM_B]: 'receptionist' } }, 4);
    expect(Object.keys(access).sort()).toEqual(['expectedVersion', 'gymAssignments', 'isOwner']);
    expect(access.expectedVersion).toBe(4);
  });

  it('forces empty assignments when the person is an owner', () => {
    const roles = { [GYM_A]: 'manager', [GYM_B]: 'receptionist' } as const;
    expect(
      toInviteBody({ name: 'O', email: 'o@example.com', phoneNumber: '', isOwner: true, roles })
        .gymAssignments,
    ).toEqual([]);
    expect(toAccessBody({ isOwner: true, roles }, 1).gymAssignments).toEqual([]);
  });
});

describe('access rules', () => {
  it('requires a role unless owner', () => {
    expect(accessIssue({ isOwner: false, roles: {} })).toMatch(/Choose a role/);
    expect(accessIssue({ isOwner: false, roles: { [GYM_A]: 'none' } })).toMatch(/Choose a role/);
    expect(accessIssue({ isOwner: false, roles: { [GYM_A]: 'manager' } })).toBeNull();
    expect(accessIssue({ isOwner: true, roles: {} })).toBeNull();
  });

  it('reads roles back from assignments and ignores unknown ones', () => {
    expect(
      assignmentsToRoles([
        { gymId: GYM_A, gymCode: 'a', gymName: 'A', role: 'manager' },
        { gymId: GYM_B, gymCode: 'b', gymName: 'B', role: 'mystery' },
      ]),
    ).toEqual({ [GYM_A]: 'manager' });
  });
});

describe('form prefill', () => {
  it('shows national digits without a trunk 0', () => {
    expect(
      profileToForm({
        id: 'i',
        tenantCode: 'k',
        name: 'K',
        contactEmail: null,
        contactPhone: '+94771234567',
        registrationFeeAmount: 1500,
        status: 'active',
        version: 2,
      }),
    ).toEqual({
      name: 'K',
      contactEmail: '',
      contactPhone: '771234567',
      registrationFeeAmount: '1500.00',
    });
    expect(
      gymToForm({
        id: 'g',
        gymCode: 'hq',
        gymName: 'HQ',
        address: null,
        phoneNumber: '+94771234567',
        status: 'active',
        version: 1,
      }).phoneNumber,
    ).toBe('771234567');
  });
});
