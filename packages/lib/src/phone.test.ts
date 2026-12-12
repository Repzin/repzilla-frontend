import { describe, expect, it } from 'vitest';
import { LK_PREFIX, e164ToLkLocal, formatPhone, lkLocalToE164 } from './phone';

describe('phone utilities', () => {
  it('exposes +94 prefix', () => {
    expect(LK_PREFIX).toBe('+94');
  });

  it('converts local Sri Lanka numbers to E.164', () => {
    expect(lkLocalToE164('077 123 4567')).toBe('+94771234567');
    expect(lkLocalToE164('771234567')).toBe('+94771234567');
    expect(lkLocalToE164('077-123-4567')).toBe('+94771234567');
    expect(lkLocalToE164('12345')).toBeNull();
  });

  it('round-trips local -> E.164 -> local and formats for display', () => {
    const e164 = lkLocalToE164('077 123 4567');
    expect(e164).toBe('+94771234567');
    const local = e164ToLkLocal(e164!);
    expect(local).toBe('771234567'); // no trunk 0: the field shows a fixed +94 prefix
    expect(lkLocalToE164(local)).toBe(e164);
    expect(formatPhone(e164!)).toBe('+94 77 123 4567');
  });
});
