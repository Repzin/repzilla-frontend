import { describe, expect, it } from 'vitest';
import { slugify } from './slug';

describe('slugify', () => {
  it('converts names into URL-safe slugs', () => {
    expect(slugify('Kandy Lift Club')).toBe('kandy-lift-club');
    expect(slugify('  Gym & Co. #1 ')).toBe('gym-co-1');
    expect(slugify('Café Fitness')).toBe('cafe-fitness');
  });

  it('handles non-Latin text and maxLength truncation cleanly', () => {
    expect(slugify('ශාඛාව')).toBe('');
    expect(slugify('alpha beta gamma', 10)).toBe('alpha-beta');
    expect(slugify('alpha-beta-gamma', 6)).toBe('alpha');
  });
});
