import { useQuery } from '@tanstack/react-query';
import { call, qk } from '@repzin/api';

// Backend max page size. Operators are a small, staff-only set, so one page covers them.
const FILTER = { page: 1, pageSize: 100 } as const;

/**
 * Operator id -> display name, for labelling "who did this" in audit trails.
 * The API only returns operator ids on audit events, so names come from the operators list.
 * One cached request (60s), and only made when `enabled` (an event has an operator actor).
 */
export function useOperatorNames(enabled: boolean): ReadonlyMap<string, string> {
  const query = useQuery({
    queryKey: qk.operators(FILTER),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/platform/operators', { query: { ...FILTER }, signal }),
    enabled,
    staleTime: 60_000,
  });
  return new Map((query.data?.items ?? []).map((o) => [o.id, o.name]));
}
