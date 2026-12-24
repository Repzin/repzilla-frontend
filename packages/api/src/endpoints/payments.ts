import { useQuery } from '@tanstack/react-query';
import { call } from '../client';
import { qk } from '../query-keys';

export function usePayments(
  tenantId: string,
  filters: {
    gymId?: string | undefined;
    from: string;
    through: string;
    page: number;
  },
  enabled: boolean,
) {
  return useQuery({
    queryKey: qk.payments(tenantId, filters),
    queryFn: ({ signal }) =>
      call('get', '/api/v1/tenants/{tenantId}/payments', {
        path: { tenantId },
        query: {
          ...(filters.gymId ? { gymId: filters.gymId } : {}),
          ...(filters.from ? { from: filters.from } : {}),
          ...(filters.through ? { through: filters.through } : {}),
          page: filters.page,
        },
        signal,
      }),
    enabled,
  });
}
