import { z } from 'zod';

export const SEARCH_MAX = 100;

const CODE_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const PHONE_PATTERN = /^\+?[0-9]{7,15}$/;
const PRINTABLE_ASCII_PATTERN = /^[\x20-\x7E]+$/;

// Messages are user-facing (shown under form fields), so they must never fall back to zod's defaults
// such as "Too small: expected string to have >=1 characters".
const CODE_FORMAT = 'Use lowercase letters, numbers and single hyphens, like kandy-lift-club';

export const tenantCode = z
  .string()
  .trim()
  .min(3, 'Use at least 3 characters')
  .max(50, 'Use 50 characters or fewer')
  .regex(CODE_PATTERN, CODE_FORMAT);
export const gymCode = z
  .string()
  .trim()
  .min(2, 'Use at least 2 characters')
  .max(50, 'Use 50 characters or fewer')
  .regex(CODE_PATTERN, CODE_FORMAT);
export const phone = z.string().trim().regex(PHONE_PATTERN, 'Enter a valid phone number');
export const personName = z
  .string()
  .trim()
  .min(1, 'Enter a name')
  .max(200, 'Keep the name under 200 characters');
export const businessName = z
  .string()
  .trim()
  .min(1, 'Enter a name')
  .max(200, 'Keep the name under 200 characters');
export const email = z
  .string()
  .trim()
  .max(320, 'Enter a valid email address')
  .pipe(z.email('Enter a valid email address'));
export const address = z.string().trim().max(500, 'Keep the address under 500 characters');
export const reason = z
  .string()
  .trim()
  .min(1, 'Enter a reason')
  .max(500, 'Keep the reason under 500 characters');
// B-26: X-Support-Reason travels in an HTTP header, which must be printable ASCII with no line breaks.
export const supportReason = z
  .string()
  .trim()
  .min(1, 'Enter a reason')
  .max(500, 'Keep the reason under 500 characters')
  .regex(PRINTABLE_ASCII_PATTERN, 'Use plain letters and numbers, without emoji or line breaks');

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
