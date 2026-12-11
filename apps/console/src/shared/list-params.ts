import { z } from 'zod';
import { searchText } from '@repzin/lib';

export const TENANT_STATUSES = ['provisioning', 'active', 'suspended', 'rejected'] as const;
export const OPERATOR_STATUSES = ['active', 'invited', 'disabled'] as const;

const page = z.coerce.number().int().min(1).catch(1);

function parse<S extends readonly string[]>(raw: URLSearchParams, statuses: S) {
  const status = statuses.find((s) => s === raw.get('status'));
  const q = searchText.safeParse(raw.get('q') ?? '');
  return {
    status: status as S[number] | undefined,
    q: q.success ? q.data : undefined,
    page: page.parse(raw.get('page') ?? 1),
  };
}

/** The URL is the only source of list state. Anything invalid falls back to the default. */
export const parseTenantParams = (raw: URLSearchParams) => parse(raw, TENANT_STATUSES);
export const parseOperatorParams = (raw: URLSearchParams) => parse(raw, OPERATOR_STATUSES);

/** Builds the query string. `page` 1 and empty values are left out. */
export function buildParams(next: {
  status?: string | undefined;
  q?: string | undefined;
  page?: number;
}) {
  const params = new URLSearchParams();
  if (next.status) params.set('status', next.status);
  if (next.q) params.set('q', next.q);
  if (next.page && next.page > 1) params.set('page', String(next.page));
  return params;
}
