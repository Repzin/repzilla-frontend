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

export function useCreateReverseRelay(tenantId: string, gymId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; credentialReference: string }) =>
      call('post', '/api/v1/platform/tenants/{tenantId}/gyms/{gymId}/reverse-relays', {
        path: { tenantId, gymId },
        body,
      }),
    onSuccess: (relay) => {
      const queryKey = qk.platformTenant(tenantId);
      client.setQueryData<PlatformTenantDetailDto>(
        queryKey,
        (detail) =>
          detail && {
            ...detail,
            gyms: detail.gyms.map((gym) =>
              gym.id === gymId ? { ...gym, reverseRelays: [...gym.reverseRelays, relay] } : gym,
            ),
          },
      );
      void client.invalidateQueries({ queryKey });
    },
  });
}

type Terminal = PlatformTenantDetailDto['gyms'][number]['terminals'][number];

export function useSaveTerminal(tenantId: string, gymId: string) {
  const client = useQueryClient();
  const queryKey = qk.platformTenant(tenantId);
  return useMutation({
    mutationFn: (
      input:
        | { name: string; terminalSerial: string; reverseRelayId: string | null }
        | { terminalId: string; expectedVersion: number; reverseRelayId: string | null },
    ): Promise<Terminal> => {
      if ('terminalId' in input) {
        const { terminalId, ...body } = input;
        return call(
          'put',
          '/api/v1/platform/tenants/{tenantId}/gyms/{gymId}/terminals/{terminalId}/reverse-relay',
          {
            path: { tenantId, gymId, terminalId },
            body,
          },
        );
      }
      return call('post', '/api/v1/platform/tenants/{tenantId}/gyms/{gymId}/terminals', {
        path: { tenantId, gymId },
        body: input,
      });
    },
    onSuccess: (saved) => {
      client.setQueryData<PlatformTenantDetailDto>(
        queryKey,
        (detail) =>
          detail && {
            ...detail,
            gyms: detail.gyms.map((gym) => {
              if (gym.id !== gymId) return gym;
              const terminals = gym.terminals.some((t) => t.id === saved.id)
                ? gym.terminals.map((t) => (t.id === saved.id ? saved : t))
                : [...gym.terminals, saved];
              return { ...gym, terminals };
            }),
          },
      );
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey });
    },
  });
}
