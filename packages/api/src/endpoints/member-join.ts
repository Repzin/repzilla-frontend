import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { call } from '../client';
import { qk } from '../query-keys';
import type { components } from '../schema';

export type MemberJoinRequestDto = components['schemas']['MemberJoinRequestDto'];
type SubmitRequest = components['schemas']['SubmitMemberJoinRequest'];

export function usePublicMemberJoinBranch(code: string) {
  return useQuery({
    queryKey: qk.memberJoinBranch(code),
    queryFn: ({ signal }) => call('get', '/api/v1/member-join/{code}', { path: { code }, signal }),
    enabled: !!code,
    retry: false,
  });
}

export function useSubmitMemberJoin(code: string) {
  return useMutation({
    mutationFn: (body: SubmitRequest) =>
      call('post', '/api/v1/member-join/{code}', { path: { code }, body }),
    gcTime: 0,
  });
}

export function useMemberJoinLink(tenantId: string, gymId: string) {
  return useQuery({
    queryKey: qk.memberJoinLink(tenantId, gymId),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/tenants/{tenantId}/gyms/{gymId}/member-join-link', {
        path: { tenantId, gymId },
        signal,
      }),
  });
}

function memberJoinRequestsOptions(tenantId: string, gymId: string, page: number) {
  return {
    queryKey: qk.memberJoinRequests(tenantId, gymId, page),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      call('get', '/api/v1/tenants/{tenantId}/gyms/{gymId}/member-join-requests', {
        path: { tenantId, gymId },
        query: { page },
        signal,
      }),
  };
}

export function useMemberJoinRequests(tenantId: string, gymId: string, page: number) {
  return useQuery(memberJoinRequestsOptions(tenantId, gymId, page));
}

export function usePendingMemberJoinCount(tenantId: string, gymIds: string[]) {
  return useQueries({
    queries: gymIds.map((gymId) => ({
      ...memberJoinRequestsOptions(tenantId, gymId, 1),
      refetchInterval: 30_000,
    })),
    combine: (results) => results.reduce((total, result) => total + (result.data?.total ?? 0), 0),
  });
}

export function useApproveMemberJoin(tenantId: string, gymId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (requestId: string) =>
      call(
        'post',
        '/api/v1/tenants/{tenantId}/gyms/{gymId}/member-join-requests/{requestId}/approve',
        {
          path: { tenantId, gymId, requestId },
        },
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: qk.memberJoinQueue(tenantId, gymId) });
      void client.invalidateQueries({ queryKey: qk.members(tenantId) });
    },
  });
}
