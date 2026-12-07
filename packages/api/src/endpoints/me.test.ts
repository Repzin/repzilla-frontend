import { describe, expect, it } from 'vitest';
import { meSchema } from './me';
import { platformMeSchema } from './platform-me';

describe('meSchema and platformMeSchema', () => {
  it('parses valid /me body and maps unknown status values to unknown', () => {
    const parsed = meSchema.parse({
      workosUserId: 'user_01',
      email: 'owner@example.com',
      emailVerified: true,
      pendingInvitations: [],
      application: null,
      tenants: [
        {
          tenantId: '00000000-0000-4000-8000-000000000001',
          tenantCode: 'kandy-lift',
          tenantName: 'Kandy Lift Club',
          tenantStatus: 'archived',
          employeeId: '00000000-0000-4000-8000-000000000002',
          employeeName: 'Test Owner',
          employeeStatus: 'active',
          isOwner: true,
          permissions: ['tenant:read'],
          gyms: [
            {
              gymId: '00000000-0000-4000-8000-000000000003',
              gymCode: 'hq',
              gymName: 'Main Branch',
              gymStatus: 'active',
              role: null,
            },
          ],
        },
      ],
    });

    expect(parsed.tenants[0]?.tenantStatus).toBe('unknown');
    expect(parsed.tenants[0]?.gyms[0]?.role).toBeNull();
  });

  it('rejects /me body missing required tenants field', () => {
    expect(() =>
      meSchema.parse({
        workosUserId: 'user_01',
        email: 'owner@example.com',
        emailVerified: true,
        pendingInvitations: [],
        application: null,
      }),
    ).toThrow();
  });

  it('parses valid /platform/me body', () => {
    const parsed = platformMeSchema.parse({
      workosUserId: 'user_op',
      email: 'operator@example.com',
      emailVerified: true,
      operator: {
        id: '00000000-0000-4000-8000-000000000010',
        name: 'Test Operator',
        status: 'active',
      },
      pendingInvitation: null,
    });

    expect(parsed.operator?.status).toBe('active');
  });
});
