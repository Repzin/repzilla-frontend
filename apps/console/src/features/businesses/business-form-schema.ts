import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Resolver } from 'react-hook-form';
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
import type { BusinessFormValues } from './bodies';

const optionalPhone = z
  .string()
  .refine((v) => v.trim() === '' || lkLocalToE164(v) !== null, 'Enter a valid mobile number');
const optionalEmail = z
  .string()
  .refine((v) => v.trim() === '' || email.safeParse(v).success, 'Enter a valid email address');

const base = {
  tenantName: businessName,
  tenantCode,
  contactPhone: optionalPhone,
  contactEmail: optionalEmail,
  registrationFeeAmount: z
    .string()
    .refine((v) => parseMoneyInput(v) !== null, 'Enter an amount like 2500 or 2500.50'),
  ownerName: personName,
  ownerPhone: optionalPhone,
  gymName: businessName,
  gymAddress: z.string().max(500, 'Keep the address under 500 characters'),
  gymPhone: optionalPhone,
  activateNow: z.enum(['now', 'pending']),
};

export const createSchema = z.object({ ...base, ownerEmail: email, gymCode });
export const editSchema = z.object({
  ...base,
  ownerEmail: z.string(),
  gymCode: z.string(),
});

export const EMPTY_BUSINESS: BusinessFormValues = {
  tenantName: '',
  tenantCode: '',
  contactPhone: '',
  contactEmail: '',
  registrationFeeAmount: '',
  ownerName: '',
  ownerEmail: '',
  ownerPhone: '',
  gymName: '',
  gymCode: '',
  gymAddress: '',
  gymPhone: '',
  activateNow: 'pending',
};

export function useBusinessForm(mode: 'create' | 'edit', defaults: BusinessFormValues) {
  return useForm<BusinessFormValues>({
    resolver: zodResolver(
      mode === 'create' ? createSchema : editSchema,
    ) as unknown as Resolver<BusinessFormValues>,
    defaultValues: defaults,
    mode: 'onTouched',
  });
}
