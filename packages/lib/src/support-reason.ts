export const SUPPORT_REASON_MAX = 500;
export const SUPPORT_REASON_ASCII_ERROR = 'Use English letters, numbers and punctuation only.';

export type SupportReasonResult = { ok: true; value: string } | { ok: false; error: string };

// Word processors and phones turn plain punctuation into look-alikes that an HTTP header rejects.
const LOOKALIKES: ReadonlyArray<[RegExp, string]> = [
  [/[‘’‚‛]/g, "'"],
  [/[“”„‟]/g, '"'],
  [/[‐-―−]/g, '-'],
  [/…/g, '...'],
  [/[  -   ]/g, ' '],
];

/**
 * Turns what a person typed into something safe for the `X-Support-Reason` header:
 * look-alike punctuation becomes ASCII, line breaks become spaces, then it is trimmed and must be
 * 1–500 printable ASCII characters.
 */
export function normalizeSupportReason(input: string): SupportReasonResult {
  let text = input;
  for (const [pattern, replacement] of LOOKALIKES) text = text.replace(pattern, replacement);
  text = text.replace(/\s*[\r\n]+\s*/g, ' ').trim();
  if (text.length === 0) return { ok: false, error: 'Enter a reason' };
  if (text.length > SUPPORT_REASON_MAX) {
    return { ok: false, error: `Keep the reason under ${SUPPORT_REASON_MAX} characters` };
  }
  if (!/^[\x20-\x7E]+$/.test(text)) return { ok: false, error: SUPPORT_REASON_ASCII_ERROR };
  return { ok: true, value: text };
}
