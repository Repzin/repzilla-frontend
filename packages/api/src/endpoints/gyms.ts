import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { call } from '../client';
import { qk } from '../query-keys';
import type { CreateGymRequest, GymDto, UpdateGymRequest } from '../types';

export const gymsQuery = (tenantId: string) =>
  queryOptions({
    queryKey: qk.gyms(tenantId),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/tenants/{tenantId}/gyms', { path: { tenantId }, signal }),
  });

/** Not paged; the server sorts by name. */
export function useGyms(tenantId: string) {
  return useQuery(gymsQuery(tenantId));
}

/** The branch switcher and the role summaries read `/me`, so every gym write refreshes it. */
function useAfterGymWrite(tenantId: string) {
  const queryClient = useQueryClient();
  return {
    replace: (gym: GymDto) => {
      queryClient.setQueryData<GymDto[]>(qk.gyms(tenantId), (old) =>
        old?.map((g) => (g.id === gym.id ? gym : g)),
      );
      void queryClient.invalidateQueries({ queryKey: qk.me() });
    },
    refetchList: () => {
      void queryClient.invalidateQueries({ queryKey: qk.gyms(tenantId), exact: true });
      void queryClient.invalidateQueries({ queryKey: qk.me() });
    },
  };
}

export function useCreateGym(tenantId: string) {
  const after = useAfterGymWrite(tenantId);
  return useMutation({
    mutationFn: (body: CreateGymRequest): Promise<GymDto> =>
      call('post', '/api/v1/tenants/{tenantId}/gyms', { path: { tenantId }, body }),
    // A new gym changes the sort order, so re-read the list instead of splicing it in.
    onSuccess: after.refetchList,
  });
}

export function useUpdateGym(tenantId: string, gymId: string) {
  const after = useAfterGymWrite(tenantId);
  return useMutation({
    mutationFn: (body: UpdateGymRequest): Promise<GymDto> =>
      call('patch', '/api/v1/tenants/{tenantId}/gyms/{gymId}', {
        path: { tenantId, gymId },
        body,
      }),
    onSuccess: after.replace,
  });
}

export type GymStatusAction = 'activate' | 'deactivate';

export function useSetGymStatus(tenantId: string, gymId: string) {
  const after = useAfterGymWrite(tenantId);
  return useMutation({
    mutationFn: (input: { action: GymStatusAction; expectedVersion: number }): Promise<GymDto> => {
      const path = { tenantId, gymId };
      const body = { expectedVersion: input.expectedVersion };
      return input.action === 'activate'
        ? call('post', '/api/v1/tenants/{tenantId}/gyms/{gymId}/activate', { path, body })
        : call('post', '/api/v1/tenants/{tenantId}/gyms/{gymId}/deactivate', { path, body });
    },
    onSuccess: after.replace,
  });
}

export function useSetGymEnrollmentMethod(tenantId: string, gymId: string) {
  const after = useAfterGymWrite(tenantId);
  return useMutation({
    mutationFn: (body: { expectedVersion: number; method: string }) =>
      call('patch', '/api/v1/tenants/{tenantId}/gyms/{gymId}/enrollment-method', {
        path: { tenantId, gymId },
        body,
      }),
    onSuccess: after.refetchList,
  });
}
