import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { logger } from '@repzin/lib';
import { call } from '../client';
import { ApiError } from '../errors';
import { qk } from '../query-keys';
import { asEmployeeStatus, asGymRole, asGymStatus, asTenantStatus } from '../types';

const meGymSchema = z.object({
  gymId: z.string(),
  gymCode: z.string(),
  gymName: z.string(),
  gymStatus: z.string().transform(asGymStatus),
  role: z
    .string()
    .nullable()
    .transform((r) => (r === null ? null : asGymRole(r))),
});

const meTenantSchema = z.object({
  tenantId: z.string(),
  tenantCode: z.string(),
  tenantName: z.string(),
  tenantStatus: z.string().transform(asTenantStatus),
  employeeId: z.string(),
  employeeName: z.string(),
  employeeStatus: z.string().transform(asEmployeeStatus),
  isOwner: z.boolean(),
  permissions: z.array(z.string()),
  gyms: z.array(meGymSchema),
});

const mePendingInvitationSchema = z.object({
  employeeId: z.string(),
  tenantId: z.string(),
  tenantName: z.string(),
  isOwner: z.boolean(),
  expiresAt: z.string().nullable(),
});

const onboardingApplicationSchema = z.object({
  tenantId: z.string(),
  status: z.string().transform(asTenantStatus),
  statusReason: z.string().nullable(),
});

export const meSchema = z.object({
  workosUserId: z.string(),
  email: z.string().nullable(),
  emailVerified: z.boolean(),
  pendingInvitations: z.array(mePendingInvitationSchema),
  application: onboardingApplicationSchema.nullable(),
  tenants: z.array(meTenantSchema),
});

export type Me = z.infer<typeof meSchema>;
export type MeTenant = z.infer<typeof meTenantSchema>;
export type MeGym = z.infer<typeof meGymSchema>;
export type MePendingInvitation = z.infer<typeof mePendingInvitationSchema>;
export type OnboardingApplication = z.infer<typeof onboardingApplicationSchema>;

export function meQuery() {
  return queryOptions({
    queryKey: qk.me(),
    queryFn: async ({ signal }): Promise<Me> => {
      const data = await call('get', '/api/v1/me', { signal });
      const parsed = meSchema.safeParse(data);
      if (!parsed.success) {
        logger.error('me.invalid', { kind: 'parse' });
        throw ApiError.fromResponse({
          status: 500,
          data: { code: 'http.error', title: 'Invalid profile response' },
          headers: {},
        });
      }
      return parsed.data;
    },
    staleTime: 60_000,
  });
}

export function useMe() {
  return useQuery(meQuery());
}
