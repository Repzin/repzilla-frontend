import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { call } from '../client';
import { qk } from '../query-keys';
import type { components } from '../schema';

export type MonthlyPackageDto = components['schemas']['MonthlyPackageDto'];
type CreateMonthlyPackageRequest = components['schemas']['CreateMonthlyPackageRequest'];
type UpdateMonthlyPackageRequest = components['schemas']['UpdateMonthlyPackageRequest'];

export function useMonthlyPackages(tenantId: string) {
  return useQuery({
    queryKey: qk.monthlyPackages(tenantId),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/tenants/{tenantId}/packages', { path: { tenantId }, signal }),
  });
}

export function useCreateMonthlyPackage(tenantId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateMonthlyPackageRequest) =>
      call('post', '/api/v1/tenants/{tenantId}/packages', { path: { tenantId }, body }),
    onSuccess: () => client.invalidateQueries({ queryKey: qk.monthlyPackages(tenantId) }),
  });
}

export function useUpdateMonthlyPackage(tenantId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ packageId, body }: { packageId: string; body: UpdateMonthlyPackageRequest }) =>
      call('patch', '/api/v1/tenants/{tenantId}/packages/{packageId}', {
        path: { tenantId, packageId },
        body,
      }),
    onSuccess: () => client.invalidateQueries({ queryKey: qk.monthlyPackages(tenantId) }),
  });
}
