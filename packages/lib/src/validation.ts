import { z } from 'zod';

export const SEARCH_MAX = 100;

const CODE_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const PHONE_PATTERN = /^\+?[0-9]{7,15}$/;
const PRINTABLE_ASCII_PATTERN = /^[\x20-\x7E]+$/;

export const tenantCode = z.string().trim().min(3).max(50).regex(CODE_PATTERN);
export const gymCode = z.string().trim().min(2).max(50).regex(CODE_PATTERN);
export const phone = z.string().trim().regex(PHONE_PATTERN);
export const personName = z.string().trim().min(1).max(200);
export const businessName = z.string().trim().min(1).max(200);
export const email = z.string().trim().max(320).pipe(z.email());
export const address = z.string().trim().max(500);
export const reason = z.string().trim().min(1).max(500);
// B-26: X-Support-Reason travels in an HTTP header, which must be printable ASCII with no line breaks.
export const supportReason = z.string().trim().min(1).max(500).regex(PRINTABLE_ASCII_PATTERN);

export const money = z
  .number()
  .finite()
  .min(0)
  .max(99_999_999.99)
  .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, {
    message: 'Amount must have at most 2 decimal places',
  });

export const optionalText = z.union([z.string(), z.null()]).transform((value) => {
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
});

export const searchText = z.string().transform((value) => {
  const trimmed = value.trim().slice(0, SEARCH_MAX);
  return trimmed === '' ? undefined : trimmed;
});
