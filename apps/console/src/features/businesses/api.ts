import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import {
  call,
  qk,
  type CreatePlatformTenantResponse,
  type PagedPlatformTenants,
  type PlatformTenantDetailDto,
  type TenantLifecycleResponse,
  type TenantListFilter,
  type TenantStatusCountsDto,
} from '@repzin/api';
import type { CreateBody, EditBody } from './bodies';

export const PAGE_SIZE = 25;

export const tenantCountsQuery = () =>
  queryOptions({
    queryKey: qk.platformTenantCounts(),
    queryFn: ({ signal }) => call('get', '/api/v1/platform/tenants/counts', { signal }),
    staleTime: 60_000,
  });

export const tenantListQuery = (filter: TenantListFilter) =>
  queryOptions({
    queryKey: qk.platformTenants(filter),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/platform/tenants', {
        query: {
          page: filter.page,
          pageSize: filter.pageSize,
          ...(filter.status ? { status: filter.status } : {}),
          ...(filter.q ? { q: filter.q } : {}),
        },
        signal,
      }),
    staleTime: 60_000,
  });

export function usePlatformTenantCounts() {
  return useQuery(tenantCountsQuery());
}

export function usePlatformTenants(filter: TenantListFilter) {
  return useQuery({ ...tenantListQuery(filter), placeholderData: keepPreviousData });
}

export function usePlatformTenant(tenantId: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: qk.platformTenant(tenantId),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/platform/tenants/{tenantId}', { path: { tenantId }, signal }),
    // A list row seeds the header while the real detail loads. It is partial, so it's stale at once.
    initialData: () => seedFromLists(queryClient, tenantId),
    initialDataUpdatedAt: 0,
  });
}

function seedFromLists(queryClient: QueryClient, tenantId: string) {
  const pages = queryClient.getQueriesData<PagedPlatformTenants>({
    queryKey: qk.platformTenantsAll(),
  });
  for (const [, page] of pages) {
    const row = page?.items.find((i) => i.id === tenantId);
    if (row) {
      return {
        id: row.id,
        tenantCode: row.tenantCode,
        name: row.name,
        status: row.status,
        origin: row.origin,
        version: row.version,
        submittedAt: row.submittedAt,
        updatedAt: row.updatedAt,
        contactEmail: null,
        contactPhone: null,
        registrationFeeAmount: 0,
        statusReason: null,
        createdByWorkosUserId: null,
        activatedAt: null,
        activatedByOperatorId: null,
        createdAt: row.updatedAt,
        owners: [],
        gyms: [],
        recentAuditEvents: [],
        partial: true,
      } as unknown as PlatformTenantDetailDto;
    }
  }
  return undefined;
}

export type LifecycleAction = 'activate' | 'reject' | 'suspend' | 'restore';

/** Never optimistic: wait for the server, then refresh the detail, the lists and the counts. */
export function useLifecycle(tenantId: string, action: LifecycleAction) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      expectedVersion: number;
      reason?: string;
    }): Promise<TenantLifecycleResponse> => {
      const path = { tenantId };
      const { expectedVersion } = input;
      const reason = input.reason ?? '';
      switch (action) {
        case 'activate':
          return call('post', '/api/v1/platform/tenants/{tenantId}/activate', {
            path,
            body: { expectedVersion },
          });
        case 'restore':
          return call('post', '/api/v1/platform/tenants/{tenantId}/restore', {
            path,
            body: { expectedVersion },
          });
        case 'reject':
          return call('post', '/api/v1/platform/tenants/{tenantId}/reject', {
            path,
            body: { expectedVersion, reason },
          });
        case 'suspend':
          return call('post', '/api/v1/platform/tenants/{tenantId}/suspend', {
            path,
            body: { expectedVersion, reason },
          });
      }
    },
    onSuccess: (response) => {
      queryClient.setQueryData<PlatformTenantDetailDto>(qk.platformTenant(tenantId), (old) =>
        old ? { ...old, status: response.status, version: response.version } : old,
      );
    },
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: qk.platformTenant(tenantId) }),
        queryClient.invalidateQueries({ queryKey: qk.platformTenantsAll() }),
        queryClient.invalidateQueries({ queryKey: qk.platformTenantCounts() }),
      ]);
    },
  });
}

export function useEditApplication(tenantId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: EditBody) =>
      call('patch', '/api/v1/platform/tenants/{tenantId}', { path: { tenantId }, body }),
    onSuccess: async (detail) => {
      queryClient.setQueryData(qk.platformTenant(tenantId), detail);
      await queryClient.invalidateQueries({ queryKey: qk.platformTenantsAll() });
    },
  });
}

export function useCreateTenant() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateBody): Promise<CreatePlatformTenantResponse> =>
      call('post', '/api/v1/platform/tenants', { body }),
    // The 503 `invitation.not_sent` also created the business, so refresh on any settle.
    onSettled: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: qk.platformTenantsAll() }),
        queryClient.invalidateQueries({ queryKey: qk.platformTenantCounts() }),
      ]);
    },
  });
}

export type { TenantStatusCountsDto };
