export const LK_PREFIX = '+94';

const NINE_DIGITS_RE = /^\d{9}$/;
const E164_LK_RE = /^\+94(\d{9})$/;
const E164_LK_GROUPS_RE = /^\+94(\d{2})(\d{3})(\d{4})$/;

export function lkLocalToE164(local: string): string | null {
  let digits = local.replace(/[\s-]/g, '');
  if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  if (!NINE_DIGITS_RE.test(digits)) return null;
  return `${LK_PREFIX}${digits}`;
}

/**
 * The nine national digits, without the trunk `0`. Form phone fields already show a fixed `+94`
 * prefix, so `0` would read as `+94 0…`. `lkLocalToE164` still accepts a leading `0` when typed.
 */
export function e164ToLkLocal(e164: string): string {
  const match = E164_LK_RE.exec(e164.trim());
  if (!match) return e164;
  return match[1] ?? e164;
}

export function formatPhone(e164: string): string {
  const match = E164_LK_GROUPS_RE.exec(e164.trim());
  if (!match) return e164;
  return `${LK_PREFIX} ${match[1]} ${match[2]} ${match[3]}`;
}
