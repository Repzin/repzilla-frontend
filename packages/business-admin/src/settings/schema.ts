import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Resolver } from 'react-hook-form';
import { z } from 'zod';
import { businessName, email, lkLocalToE164, parseMoneyInput } from '@repzin/lib';
import type { SettingsFormValues } from '../bodies';

const settingsSchema = z.object({
  name: businessName,
  contactEmail: z
    .string()
    .refine((v) => v.trim() === '' || email.safeParse(v).success, 'Enter a valid email address'),
  contactPhone: z
    .string()
    .refine((v) => v.trim() === '' || lkLocalToE164(v) !== null, 'Enter a valid mobile number'),
  registrationFeeAmount: z
    .string()
    .refine((v) => parseMoneyInput(v) !== null, 'Enter an amount like 2500 or 2500.50'),
});

export function useSettingsForm(defaults: SettingsFormValues) {
  return useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema) as unknown as Resolver<SettingsFormValues>,
    defaultValues: defaults,
    mode: 'onTouched',
  });
}
