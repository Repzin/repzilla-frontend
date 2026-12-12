import { lkLocalToE164, e164ToLkLocal } from '@repzin/lib';
import type { PlatformTenantDetailDto } from '@repzin/api';
import { parseMoneyInput } from '@repzin/lib';

export interface BusinessFormValues {
  tenantName: string;
  tenantCode: string;
  contactPhone: string;
  contactEmail: string;
  registrationFeeAmount: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  gymName: string;
  gymCode: string;
  gymAddress: string;
  gymPhone: string;
  activateNow: 'now' | 'pending';
}

export interface EditBody {
  expectedVersion: number;
  tenantCode: string;
  tenantName: string;
  contactEmail: string | null;
  contactPhone: string | null;
  registrationFeeAmount: number;
  gymName: string;
  gymAddress: string | null;
  gymPhone: string | null;
  ownerName: string;
  ownerPhone: string | null;
}

export interface CreateBody {
  tenantName: string;
  tenantCode: string;
  contactEmail: string | null;
  contactPhone: string | null;
  registrationFeeAmount: number;
  activateNow: boolean;
  gymName: string;
  gymCode: string;
  gymAddress: string | null;
  gymPhone: string | null;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string | null;
}

const orNull = (v: string) => (v.trim() === '' ? null : v.trim());
const phoneOrNull = (v: string) => (v.trim() === '' ? null : lkLocalToE164(v));

function fee(v: string): number {
  const n = parseMoneyInput(v);
  if (n === null) throw new Error('Invalid registration fee');
  return n;
}

/** Full-body PATCH: every key, `null` for empty optionals, `expectedVersion` from the detail. */
export function toEditApplicationBody(
  form: BusinessFormValues,
  detail: Pick<PlatformTenantDetailDto, 'version'>,
): EditBody {
  return {
    expectedVersion: detail.version,
    tenantCode: form.tenantCode.trim(),
    tenantName: form.tenantName.trim(),
    contactEmail: orNull(form.contactEmail),
    contactPhone: phoneOrNull(form.contactPhone),
    registrationFeeAmount: fee(form.registrationFeeAmount),
    gymName: form.gymName.trim(),
    gymAddress: orNull(form.gymAddress),
    gymPhone: phoneOrNull(form.gymPhone),
    ownerName: form.ownerName.trim(),
    ownerPhone: phoneOrNull(form.ownerPhone),
  };
}

export function toCreateTenantBody(form: BusinessFormValues): CreateBody {
  return {
    tenantName: form.tenantName.trim(),
    tenantCode: form.tenantCode.trim(),
    contactEmail: orNull(form.contactEmail),
    contactPhone: phoneOrNull(form.contactPhone),
    registrationFeeAmount: fee(form.registrationFeeAmount),
    activateNow: form.activateNow === 'now',
    gymName: form.gymName.trim(),
    gymCode: form.gymCode.trim(),
    gymAddress: orNull(form.gymAddress),
    gymPhone: phoneOrNull(form.gymPhone),
    ownerName: form.ownerName.trim(),
    ownerEmail: form.ownerEmail.trim(),
    ownerPhone: phoneOrNull(form.ownerPhone),
  };
}

const local = (e164: string | null) => (e164 ? e164ToLkLocal(e164) : '');

/** Prefill for the edit form from the first owner and first branch. */
export function detailToFormValues(detail: PlatformTenantDetailDto): BusinessFormValues {
  const owner = detail.owners[0];
  const gym = detail.gyms[0];
  return {
    tenantName: detail.name,
    tenantCode: detail.tenantCode,
    contactPhone: local(detail.contactPhone),
    contactEmail: detail.contactEmail ?? '',
    registrationFeeAmount: String(detail.registrationFeeAmount),
    ownerName: owner?.name ?? '',
    ownerEmail: owner?.email ?? '',
    ownerPhone: local(owner?.phoneNumber ?? null),
    gymName: gym?.gymName ?? '',
    gymCode: gym?.gymCode ?? '',
    gymAddress: gym?.address ?? '',
    gymPhone: local(gym?.phoneNumber ?? null),
    activateNow: 'pending',
  };
}
