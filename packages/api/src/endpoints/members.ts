import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { call } from '../client';
import { qk, type MemberSearch } from '../query-keys';
import type { components } from '../schema';

export type MemberDto = components['schemas']['MemberDto'];
export type RegistrationDto = components['schemas']['RegistrationDto'];
type Register = components['schemas']['RegisterMemberRequest'];
type RegisterExisting = components['schemas']['RegisterExistingMemberRequest'];
type Update = components['schemas']['UpdateMemberRequest'];
type ChangeStatus = components['schemas']['ChangeRegistrationStatusRequest'];

export function useMembers(tenantId: string, filters: MemberSearch, enabled: boolean) {
  return useQuery({
    queryKey: qk.memberList(tenantId, filters),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/tenants/{tenantId}/members', {
        path: { tenantId },
        query: {
          ...(filters.gymId ? { gymId: filters.gymId } : {}),
          ...(filters.status ? { status: filters.status } : {}),
          search: filters.search,
          page: filters.page,
        },
        signal,
      }),
    enabled,
  });
}

export function useMember(
  tenantId: string,
  memberId: string,
  gymId: string | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: qk.member(tenantId, memberId, gymId),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/tenants/{tenantId}/members/{memberId}', {
        path: { tenantId, memberId },
        query: gymId ? { gymId } : {},
        signal,
      }),
    enabled,
  });
}

export function useMemberRegistrationHistory(
  tenantId: string,
  gymId: string,
  registrationId: string,
  enabled = true,
) {
  return useQuery({
    queryKey: qk.registrationHistory(tenantId, gymId, registrationId),
    enabled,
    queryFn: ({ signal }) =>
      call(
        'get',
        '/api/v1/tenants/{tenantId}/members/branches/{gymId}/registrations/{registrationId}/history',
        {
          path: { tenantId, gymId, registrationId },
          signal,
        },
      ),
  });
}

function useRefreshMembers(tenantId: string) {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: qk.members(tenantId) });
}

export function useRegisterMember(tenantId: string, gymId: string) {
  const onSuccess = useRefreshMembers(tenantId);
  return useMutation({
    mutationFn: (body: Register) =>
      call('post', '/api/v1/tenants/{tenantId}/members/branches/{gymId}/registrations', {
        path: { tenantId, gymId },
        body,
      }),
    onSuccess,
  });
}

export function useRegisterExistingMember(tenantId: string, gymId: string) {
  const onSuccess = useRefreshMembers(tenantId);
  return useMutation({
    mutationFn: (body: RegisterExisting) =>
      call('post', '/api/v1/tenants/{tenantId}/members/branches/{gymId}/registrations/existing', {
        path: { tenantId, gymId },
        body,
      }),
    onSuccess,
  });
}

export function useUpdateMember(tenantId: string, gymId: string, memberId: string) {
  const onSuccess = useRefreshMembers(tenantId);
  return useMutation({
    mutationFn: (body: Update) =>
      call('patch', '/api/v1/tenants/{tenantId}/members/branches/{gymId}/profiles/{memberId}', {
        path: { tenantId, gymId, memberId },
        body,
      }),
    onSuccess,
  });
}

export function useChangeMemberRegistrationStatus(
  tenantId: string,
  gymId: string,
  registrationId: string,
) {
  const onSuccess = useRefreshMembers(tenantId);
  return useMutation({
    mutationFn: (body: ChangeStatus) =>
      call(
        'patch',
        '/api/v1/tenants/{tenantId}/members/branches/{gymId}/registrations/{registrationId}',
        {
          path: { tenantId, gymId, registrationId },
          body,
        },
      ),
    onSuccess,
  });
}
