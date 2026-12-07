import { describe, expect, it } from 'vitest';
import { formatLkr, parseMoneyInput } from './money';

describe('money utilities', () => {
  it('formats LKR with two decimals', () => {
    expect(formatLkr(1500)).toBe('LKR 1,500.00');
    expect(formatLkr(0)).toBe('LKR 0.00');
  });

  it('parses valid money strings and rejects invalid ones', () => {
    expect(parseMoneyInput('1,500.5')).toBe(1500.5);
    expect(parseMoneyInput(' 2 000 ')).toBe(2000);
    expect(parseMoneyInput('0')).toBe(0);
    expect(parseMoneyInput('99999999.99')).toBe(99999999.99);
    expect(parseMoneyInput('1.234')).toBeNull();
    expect(parseMoneyInput('-1')).toBeNull();
    expect(parseMoneyInput('100000000')).toBeNull();
    expect(parseMoneyInput('abc')).toBeNull();
    expect(parseMoneyInput('')).toBeNull();
  });
});
