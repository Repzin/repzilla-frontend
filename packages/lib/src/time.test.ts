import { describe, expect, it } from 'vitest';
import {
  TIME_ZONE,
  asInstant,
  asPlainDate,
  formatDate,
  formatDateTime,
  formatRelative,
  todayInColombo,
} from './time';

describe('time utilities', () => {
  it('uses Asia/Colombo timezone', () => {
    expect(TIME_ZONE).toBe('Asia/Colombo');
  });

  it('formats UTC instant in Asia/Colombo (UTC+5:30)', () => {
    const instant = asInstant('2026-12-04T20:00:00Z');
    expect(formatDate(instant)).toBe('5 Dec 2026');
    expect(formatDateTime(instant)).toContain('5 Dec 2026');
  });

  it('changes the Sri Lankan calendar day at 18:30 UTC', () => {
    expect(formatDate(asInstant('2026-12-31T18:29:59Z'))).toBe('31 Dec 2026');
    expect(formatDate(asInstant('2026-12-31T18:30:00Z'))).toBe('1 Jan 2027');
  });

  it('rejects invalid instants and calendar dates', () => {
    expect(() => asInstant('2026-12-04')).toThrow();
    expect(() => asInstant('not-a-date')).toThrow();
    expect(() => asPlainDate('2026-02-30')).toThrow();
    expect(() => asPlainDate('2026-13-01')).toThrow();
    expect(asPlainDate('2026-12-04')).toBe('2026-12-04');
  });

  it('formats relative time and todayInColombo', () => {
    const now = asInstant('2026-12-07T12:00:00Z');
    const twoHoursAgo = asInstant('2026-12-07T10:00:00Z');
    expect(formatRelative(twoHoursAgo, now)).toMatch(/2 hours ago/i);
    expect(todayInColombo()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
