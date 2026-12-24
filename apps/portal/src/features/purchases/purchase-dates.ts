/** Calendar-month coverage, with the final included date shown to staff. */
export function lastCoveredDate(startsOn: string, months: number): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startsOn) || !Number.isInteger(months) || months < 1) return null;
  const [year, month, day] = startsOn.split('-').map(Number);
  const targetMonth = month! - 1 + months;
  const targetYear = year! + Math.floor(targetMonth / 12);
  if (targetYear > 9999) return null;
  const target = new Date(0);
  target.setUTCFullYear(targetYear, (targetMonth % 12) + 1, 0);
  const finalDay = Math.min(day!, target.getUTCDate());
  target.setUTCFullYear(targetYear, targetMonth % 12, finalDay);
  target.setUTCDate(target.getUTCDate() - 1);
  return target.toISOString().slice(0, 10);
}
