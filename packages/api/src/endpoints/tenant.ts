import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { call } from '../client';
import { qk } from '../query-keys';
import type { TenantProfileDto, UpdateTenantRequest } from '../types';

export const tenantProfileQuery = (tenantId: string) =>
  queryOptions({
    queryKey: qk.tenant(tenantId),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/tenants/{tenantId}', { path: { tenantId }, signal }),
  });

export function useTenantProfile(tenantId: string) {
  return useQuery(tenantProfileQuery(tenantId));
}

/** Never optimistic. The response replaces the cached profile; `/me` carries the business name in the shell. */
export function useUpdateTenant(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateTenantRequest): Promise<TenantProfileDto> =>
      call('patch', '/api/v1/tenants/{tenantId}', { path: { tenantId }, body }),
    onSuccess: (profile) => {
      queryClient.setQueryData(qk.tenant(tenantId), profile);
      void queryClient.invalidateQueries({ queryKey: qk.me() });
    },
  });
}
