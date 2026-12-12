import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Resolver } from 'react-hook-form';
import { z } from 'zod';
import { businessName, gymCode, lkLocalToE164 } from '@repzin/lib';
import type { GymFormValues } from '../bodies';

const base = {
  gymName: businessName,
  address: z.string().max(500, 'Keep the address under 500 characters'),
  phoneNumber: z
    .string()
    .refine((v) => v.trim() === '' || lkLocalToE164(v) !== null, 'Enter a valid mobile number'),
};

const createSchema = z.object({ ...base, gymCode });
// The code is read-only when editing, so it is not validated.
const editSchema = z.object({ ...base, gymCode: z.string() });

export function useGymForm(mode: 'create' | 'edit', defaults: GymFormValues) {
  return useForm<GymFormValues>({
    resolver: zodResolver(
      mode === 'create' ? createSchema : editSchema,
    ) as unknown as Resolver<GymFormValues>,
    defaultValues: defaults,
    mode: 'onTouched',
  });
}
