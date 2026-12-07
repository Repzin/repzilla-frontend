import { queryOptions, useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { logger } from '@repzin/lib';
import { call } from '../client';
import { ApiError } from '../errors';
import { qk } from '../query-keys';
import { asOperatorStatus } from '../types';

const platformOperatorSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  status: z.string().transform(asOperatorStatus),
});

const pendingOperatorInvitationSchema = z.object({
  operatorId: z.string(),
  name: z.string(),
  expiresAt: z.string().nullable(),
});

export const platformMeSchema = z.object({
  workosUserId: z.string(),
  email: z.string().nullable(),
  emailVerified: z.boolean(),
  operator: platformOperatorSummarySchema.nullable(),
  pendingInvitation: pendingOperatorInvitationSchema.nullable(),
});

export type PlatformMe = z.infer<typeof platformMeSchema>;

export function platformMeQuery() {
  return queryOptions({
    queryKey: qk.platformMe(),
    queryFn: async ({ signal }): Promise<PlatformMe> => {
      const data = await call('get', '/api/v1/platform/me', { signal });
      const parsed = platformMeSchema.safeParse(data);
      if (!parsed.success) {
        logger.error('platform_me.invalid', { kind: 'parse' });
        throw ApiError.fromResponse({
          status: 500,
          data: { code: 'http.error', title: 'Invalid operator profile response' },
          headers: {},
        });
      }
      return parsed.data;
    },
    staleTime: 60_000,
  });
}

export function usePlatformMe() {
  return useQuery(platformMeQuery());
}
