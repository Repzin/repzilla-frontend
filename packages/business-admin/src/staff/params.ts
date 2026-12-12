import { z } from 'zod';
import { EMPLOYEE_STATUSES } from '@repzin/api';
import { searchText } from '@repzin/lib';

const page = z.coerce.number().int().min(1).catch(1);
const gymId = z.guid();

export interface StaffParams {
  q: string | undefined;
  status: (typeof EMPLOYEE_STATUSES)[number] | undefined;
  gymId: string | undefined;
  page: number;
}

/** The URL is the only source of the staff filter. Anything invalid falls back to the default. */
export function parseStaffParams(raw: URLSearchParams): StaffParams {
  const q = searchText.safeParse(raw.get('q') ?? '');
  const gym = gymId.safeParse(raw.get('gymId'));
  return {
    q: q.success ? q.data : undefined,
    status: EMPLOYEE_STATUSES.find((s) => s === raw.get('status')),
    gymId: gym.success ? gym.data : undefined,
    page: page.parse(raw.get('page') ?? 1),
  };
}

/** Empty values and page 1 are left out, so the default list has a clean URL. */
export function buildStaffParams(next: Partial<StaffParams>): URLSearchParams {
  const params = new URLSearchParams();
  if (next.q) params.set('q', next.q);
  if (next.status) params.set('status', next.status);
  if (next.gymId) params.set('gymId', next.gymId);
  if (next.page && next.page > 1) params.set('page', String(next.page));
  return params;
}
