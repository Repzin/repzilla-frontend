import { describe, expect, it } from 'vitest';
import { normalizeSupportReason } from './support-reason';

describe('normalizeSupportReason', () => {
  it('trims and keeps plain text', () => {
    expect(normalizeSupportReason('  Fixing branch hours  ')).toEqual({
      ok: true,
      value: 'Fixing branch hours',
    });
  });

  it('replaces smart quotes, dashes and ellipses', () => {
    expect(normalizeSupportReason('It’s “the” fix – done…')).toEqual({
      ok: true,
      value: 'It\'s "the" fix - done...',
    });
  });

  it('turns line breaks into single spaces', () => {
    expect(normalizeSupportReason('line one\r\n\nline two')).toEqual({
      ok: true,
      value: 'line one line two',
    });
  });

  it('rejects empty and whitespace-only input', () => {
    expect(normalizeSupportReason('   ')).toEqual({ ok: false, error: 'Enter a reason' });
  });

  it('rejects text over 500 characters', () => {
    expect(normalizeSupportReason('a'.repeat(501)).ok).toBe(false);
    expect(normalizeSupportReason('a'.repeat(500)).ok).toBe(true);
  });

  it('rejects non-ASCII text with the English-only message', () => {
    expect(normalizeSupportReason('ශාඛාව')).toEqual({
      ok: false,
      error: 'Use English letters, numbers and punctuation only.',
    });
    expect(normalizeSupportReason('ok 😀').ok).toBe(false);
  });
});
