import { z } from 'zod';
import {
  businessName,
  email,
  gymCode,
  lkLocalToE164,
  parseMoneyInput,
  personName,
  tenantCode,
} from '@repzin/lib';
import type { Me } from '@repzin/api';

export const STEPS = ['business', 'owner', 'branch', 'fee', 'review'] as const;
export type StepKey = (typeof STEPS)[number];
export const FORM_STEPS = ['business', 'owner', 'branch', 'fee'] as const;
export type FormStepKey = (typeof FORM_STEPS)[number];

/** A local phone is valid when it converts to E.164. */
const localPhone = z
  .string()
  .refine((v) => lkLocalToE164(v) !== null, 'Enter a valid mobile number');
const optionalLocalPhone = z
  .string()
  .refine((v) => v.trim() === '' || lkLocalToE164(v) !== null, 'Enter a valid mobile number');
const optionalEmail = z
  .string()
  .refine((v) => v.trim() === '' || email.safeParse(v).success, 'Enter a valid email address');
const optionalAddress = z.string().max(500, 'Keep the address under 500 characters');

export const businessStepSchema = z.object({
  tenantName: businessName,
  tenantCode,
  contactPhone: optionalLocalPhone,
  contactEmail: optionalEmail,
});

export const ownerStepSchema = z.object({
  ownerName: personName,
  ownerPhone: localPhone,
});

export const branchStepSchema = z.object({
  gymName: businessName,
  gymCode,
  gymAddress: optionalAddress,
  gymPhone: optionalLocalPhone,
});

export const feeStepSchema = z.object({
  registrationFeeAmount: z
    .string()
    .refine((v) => parseMoneyInput(v) !== null, 'Enter an amount like 2500 or 2500.50'),
});

export const STEP_SCHEMAS = {
  business: businessStepSchema,
  owner: ownerStepSchema,
  branch: branchStepSchema,
  fee: feeStepSchema,
} as const;

export type BusinessValues = z.infer<typeof businessStepSchema>;
export type OwnerValues = z.infer<typeof ownerStepSchema>;
export type BranchValues = z.infer<typeof branchStepSchema>;
export type FeeValues = z.infer<typeof feeStepSchema>;

export const EMPTY_VALUES = {
  tenantName: '',
  tenantCode: '',
  contactPhone: '',
  contactEmail: '',
  ownerName: '',
  ownerPhone: '',
  gymName: '',
  gymCode: '',
  gymAddress: '',
  gymPhone: '',
  registrationFeeAmount: '',
} as const;

export type FullValues = { -readonly [K in keyof typeof EMPTY_VALUES]: string };

/** Every field defined (as ''), so React Hook Form always has a default. */
export function withDefaults(values: DraftValues): FullValues {
  const out: FullValues = { ...EMPTY_VALUES };
  for (const key of Object.keys(EMPTY_VALUES) as Array<keyof FullValues>) {
    out[key] = values[key] ?? '';
  }
  return out;
}

/** Stored drafts hold plain strings only; anything else is dropped. */
export const draftValuesSchema = z
  .object({
    tenantName: z.string(),
    tenantCode: z.string(),
    contactPhone: z.string(),
    contactEmail: z.string(),
    ownerName: z.string(),
    ownerPhone: z.string(),
    gymName: z.string(),
    gymCode: z.string(),
    gymAddress: z.string(),
    gymPhone: z.string(),
    registrationFeeAmount: z.string(),
  })
  .partial();

export type DraftValues = z.infer<typeof draftValuesSchema>;

export const draftSchema = z
  .object({
    values: draftValuesSchema,
    codeEditedByUser: z.boolean(),
    gymCodeEditedByUser: z.boolean(),
    submitted: z.object({
      values: draftValuesSchema,
      tenantName: z.string(),
      submittedAt: z.string(),
    }),
  })
  .partial();

/** The first step whose schema fails on these values, or null when all pass. */
export function firstInvalidStep(values: DraftValues): FormStepKey | null {
  const merged = withDefaults(values);
  return FORM_STEPS.find((step) => !STEP_SCHEMAS[step].safeParse(merged).success) ?? null;
}

/** Steps before `step` that must be valid for the user to be on `step`. */
export function firstInvalidBefore(step: StepKey, values: DraftValues): FormStepKey | null {
  const index = STEPS.indexOf(step);
  const merged = withDefaults(values);
  return FORM_STEPS.slice(0, index).find((s) => !STEP_SCHEMAS[s].safeParse(merged).success) ?? null;
}

export const FIELD_STEP: Record<string, FormStepKey> = {
  tenantName: 'business',
  tenantCode: 'business',
  contactEmail: 'business',
  contactPhone: 'business',
  ownerName: 'owner',
  ownerPhone: 'owner',
  gymName: 'branch',
  gymCode: 'branch',
  gymAddress: 'branch',
  gymPhone: 'branch',
  registrationFeeAmount: 'fee',
};

export const STEP_FIELDS: Record<FormStepKey, readonly string[]> = {
  business: ['tenantName', 'tenantCode', 'contactPhone', 'contactEmail'],
  owner: ['ownerName', 'ownerPhone'],
  branch: ['gymName', 'gymCode', 'gymAddress', 'gymPhone'],
  fee: ['registrationFeeAmount'],
};

export interface SubmitBody {
  tenantName: string;
  tenantCode: string;
  contactEmail: string | null;
  contactPhone: string | null;
  ownerName: string;
  ownerPhone: string;
  gymName: string;
  gymCode: string;
  gymAddress: string | null;
  gymPhone: string | null;
  registrationFeeAmount: number;
}

const orNull = (value: string): string | null => (value.trim() === '' ? null : value.trim());
const phoneOrNull = (value: string): string | null =>
  value.trim() === '' ? null : lkLocalToE164(value);

/**
 * Every key is sent; optional values are `null`, never left out. The owner's email is not sent:
 * the backend reads it from the token. Throws when any step is invalid.
 */
export function toSubmitBody(draft: DraftValues, _me?: Pick<Me, 'email'>): SubmitBody {
  const v = withDefaults(draft);
  const invalid = firstInvalidStep(v);
  if (invalid) throw new Error(`Cannot build the application: the ${invalid} step is invalid`);
  const fee = parseMoneyInput(v.registrationFeeAmount);
  const ownerPhone = lkLocalToE164(v.ownerPhone);
  if (fee === null || ownerPhone === null) throw new Error('Cannot build the application');
  return {
    tenantName: v.tenantName.trim(),
    tenantCode: v.tenantCode.trim(),
    contactEmail: orNull(v.contactEmail),
    contactPhone: phoneOrNull(v.contactPhone),
    ownerName: v.ownerName.trim(),
    ownerPhone,
    gymName: v.gymName.trim(),
    gymCode: v.gymCode.trim(),
    gymAddress: orNull(v.gymAddress),
    gymPhone: phoneOrNull(v.gymPhone),
    registrationFeeAmount: fee,
  };
}
