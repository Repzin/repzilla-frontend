const lkrNumberFormatter = new Intl.NumberFormat('en-LK', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const MONEY_INPUT_RE = /^\d+(?:\.\d{1,2})?$/;
const MAX_MONEY = 99_999_999.99;

export function formatLkr(amount: number): string {
  return `LKR ${lkrNumberFormatter.format(amount)}`;
}

export function parseMoneyInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/[\s,]/g, '');
  if (!MONEY_INPUT_RE.test(cleaned)) return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > MAX_MONEY) return null;
  return parsed;
}
