import { describe, expect, it } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('lets the later radius token win', () => {
    expect(cn('rounded-control', 'rounded-card')).toBe('rounded-card');
  });
  it('lets the later colour token win', () => {
    expect(cn('bg-surface', 'bg-canvas')).toBe('bg-canvas');
  });
  it('keeps a text colour and a text size together', () => {
    expect(cn('text-ink', 'text-sm')).toBe('text-ink text-sm');
  });
  it('drops falsy values', () => {
    expect(cn('a', false, undefined, 'b')).toBe('a b');
  });
});
