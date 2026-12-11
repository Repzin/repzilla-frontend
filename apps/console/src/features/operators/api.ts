import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { call, qk, type OperatorListFilter } from '@repzin/api';

export const OPERATOR_PAGE_SIZE = 25;

export function useOperators(filter: OperatorListFilter) {
  return useQuery({
    queryKey: qk.operators(filter),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/platform/operators', {
        query: {
          page: filter.page,
          pageSize: filter.pageSize,
          ...(filter.status ? { status: filter.status } : {}),
          ...(filter.q ? { q: filter.q } : {}),
        },
        signal,
      }),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export function useInviteOperator() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: { name: string; email: string }) =>
      call('post', '/api/v1/platform/operators', { body }),
    // The 503 `invitation.not_sent` also created the operator.
    onSettled: () => queryClient.invalidateQueries({ queryKey: qk.operatorsAll() }),
  });
}

export function useDisableOperator() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { operatorId: string; expectedVersion: number }) =>
      call('post', '/api/v1/platform/operators/{operatorId}/disable', {
        path: { operatorId: input.operatorId },
        body: { expectedVersion: input.expectedVersion },
      }),
    // TODO(B-15): disable returns 204, so refetch the list.
    onSettled: () => queryClient.invalidateQueries({ queryKey: qk.operatorsAll() }),
  });
}

export function useAcceptOperatorInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => call('post', '/api/v1/platform/invitations/accept', {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: qk.platformMe() }),
  });
}
