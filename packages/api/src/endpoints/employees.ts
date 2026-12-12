import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { call } from '../client';
import { isApiError } from '../errors';
import { qk, type EmployeeListFilter } from '../query-keys';
import type {
  EmployeeListItemDto,
  InviteEmployeeRequest,
  InviteEmployeeResponse,
  PagedEmployees,
  UpdateEmployeeAccessRequest,
} from '../types';

export const employeesQuery = (tenantId: string, filter: EmployeeListFilter) =>
  queryOptions({
    queryKey: qk.employees(tenantId, filter),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/tenants/{tenantId}/employees', {
        path: { tenantId },
        query: {
          page: filter.page,
          pageSize: filter.pageSize,
          ...(filter.q ? { q: filter.q } : {}),
          ...(filter.status ? { status: filter.status } : {}),
          ...(filter.gymId ? { gymId: filter.gymId } : {}),
        },
        signal,
      }),
  });

/** Filtering, searching and paging all happen on the server; the total is the filtered total. */
export function useEmployees(tenantId: string, filter: EmployeeListFilter) {
  return useQuery({ ...employeesQuery(tenantId, filter), placeholderData: keepPreviousData });
}

/** A row from any cached list page, with the time that page was fetched. */
function seedFromLists(queryClient: QueryClient, tenantId: string, employeeId: string) {
  const queries = queryClient.getQueryCache().findAll({ queryKey: qk.employeesAll(tenantId) });
  for (const query of queries) {
    const row = (query.state.data as PagedEmployees | undefined)?.items.find(
      (e) => e.id === employeeId,
    );
    if (row) return { row, updatedAt: query.state.dataUpdatedAt };
  }
  return undefined;
}

/**
 * One request to `GET …/employees/{id}`. A cached list row seeds the first paint (it is the same
 * DTO); it counts as exactly as old as the list page it came from, so TanStack refetches when stale.
 * A 404 means "not in this business" and is never retried.
 */
export function useEmployee(tenantId: string, employeeId: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: qk.employee(tenantId, employeeId),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/tenants/{tenantId}/employees/{employeeId}', {
        path: { tenantId, employeeId },
        signal,
      }),
    initialData: () => seedFromLists(queryClient, tenantId, employeeId)?.row,
    initialDataUpdatedAt: () => seedFromLists(queryClient, tenantId, employeeId)?.updatedAt,
    retry: (count, error) => !(isApiError(error) && error.status === 404) && count < 2,
  });
}

function useRefreshEmployees(tenantId: string) {
  const queryClient = useQueryClient();
  return (employeeId?: string) => {
    void queryClient.invalidateQueries({ queryKey: qk.employeesAll(tenantId) });
    // The single-employee key is NOT under the list prefix, so it is invalidated on its own.
    if (employeeId) {
      void queryClient.invalidateQueries({ queryKey: qk.employee(tenantId, employeeId) });
    }
  };
}

/**
 * Settles on success AND on failure: a 503 `invitation.not_sent` still created the person, so the
 * list must refresh. The caller must never resubmit after a 503.
 */
export function useInviteEmployee(tenantId: string) {
  const refresh = useRefreshEmployees(tenantId);
  return useMutation({
    mutationFn: (body: InviteEmployeeRequest): Promise<InviteEmployeeResponse> =>
      call('post', '/api/v1/tenants/{tenantId}/employees', { path: { tenantId }, body }),
    onSettled: () => refresh(),
  });
}

export function useUpdateEmployeeAccess(tenantId: string, employeeId: string) {
  const refresh = useRefreshEmployees(tenantId);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: UpdateEmployeeAccessRequest): Promise<void> =>
      call('put', '/api/v1/tenants/{tenantId}/employees/{employeeId}/access', {
        path: { tenantId, employeeId },
        body,
      }),
    onSettled: () => {
      refresh(employeeId);
    },
    // Owner and branch changes can change `/me` (permissions, gyms) for the person affected.
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: qk.me() }),
  });
}

export type EmployeeAction = 'disable' | 'enable' | 'resend-invite' | 'revoke-invite';

/** Never optimistic. `expectedVersion` is required for disable and enable only. */
export function useEmployeeAction(tenantId: string, employeeId: string) {
  const refresh = useRefreshEmployees(tenantId);
  return useMutation({
    mutationFn: (input: { action: EmployeeAction; expectedVersion?: number }): Promise<void> => {
      const path = { tenantId, employeeId };
      switch (input.action) {
        case 'disable':
          return call('post', '/api/v1/tenants/{tenantId}/employees/{employeeId}/disable', {
            path,
            body: { expectedVersion: input.expectedVersion ?? 0 },
          });
        case 'enable':
          return call('post', '/api/v1/tenants/{tenantId}/employees/{employeeId}/enable', {
            path,
            body: { expectedVersion: input.expectedVersion ?? 0 },
          });
        case 'resend-invite':
          return call('post', '/api/v1/tenants/{tenantId}/employees/{employeeId}/resend-invite', {
            path,
          });
        case 'revoke-invite':
          return call('post', '/api/v1/tenants/{tenantId}/employees/{employeeId}/revoke-invite', {
            path,
          });
      }
    },
    onSettled: () => refresh(employeeId),
  });
}

export type { EmployeeListItemDto };
