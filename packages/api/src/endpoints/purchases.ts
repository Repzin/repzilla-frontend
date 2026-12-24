import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { call } from '../client';
import { qk } from '../query-keys';
import type { components } from '../schema';

export type PurchaseDto = components['schemas']['PurchaseDto'];
export type PurchaseMemberDto = components['schemas']['PurchaseMemberDto'];
export type PurchasePackageRequest = components['schemas']['PurchasePackageRequest'];

export function usePurchaseOffers(tenantId: string, gymId: string) {
  return useQuery({
    queryKey: qk.purchaseOffers(tenantId, gymId),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/tenants/{tenantId}/gyms/{gymId}/purchase-packages', {
        path: { tenantId, gymId },
        signal,
      }),
  });
}

export function usePurchases(tenantId: string, gymId: string, page: number) {
  return useQuery({
    queryKey: qk.purchases(tenantId, gymId, page),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/tenants/{tenantId}/gyms/{gymId}/purchases', {
        path: { tenantId, gymId },
        query: { page },
        signal,
      }),
  });
}

export function usePurchasePackage(tenantId: string, gymId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: PurchasePackageRequest) =>
      call('post', '/api/v1/tenants/{tenantId}/gyms/{gymId}/purchases', {
        path: { tenantId, gymId },
        body,
      }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: qk.purchasesAll(tenantId, gymId) });
      void client.invalidateQueries({ queryKey: qk.members(tenantId) });
      void client.invalidateQueries({ queryKey: qk.paymentsAll(tenantId) });
    },
  });
}
