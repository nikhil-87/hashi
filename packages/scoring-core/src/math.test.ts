import { describe, expect, it } from 'vitest';
import {
  canonical,
  clamp,
  hasOverlap,
  intersect,
  jaccard,
  normalize,
  overlapCoefficient,
  round,
} from './math.js';

describe('math helpers', () => {
  it('clamps within bounds', () => {
    expect(clamp(-1)).toBe(0);
    expect(clamp(2)).toBe(1);
    expect(clamp(0.5)).toBe(0.5);
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('normalizes ranges and guards degenerate ranges', () => {
    expect(normalize(5, 0, 10)).toBe(0.5);
    expect(normalize(20, 0, 10)).toBe(1);
    expect(normalize(5, 10, 10)).toBe(0);
  });

  it('rounds to decimals', () => {
    expect(round(1.2345, 2)).toBe(1.23);
    expect(round(1.6)).toBe(2);
  });

  it('canonicalizes tokens', () => {
    expect(canonical('  React   JS ')).toBe('react js');
  });

  it('computes jaccard similarity case-insensitively', () => {
    expect(jaccard(['React', 'Node'], ['react', 'node'])).toBe(1);
    expect(jaccard(['a', 'b'], ['b', 'c'])).toBeCloseTo(1 / 3);
    expect(jaccard([], [])).toBe(0);
  });

  it('computes overlap coefficient rewarding subset coverage', () => {
    expect(overlapCoefficient(['ts'], ['ts', 'react', 'node'])).toBe(1);
    expect(overlapCoefficient([], ['x'])).toBe(0);
  });

  it('intersects and detects overlap', () => {
    expect(intersect(['React', 'Vue'], ['vue'])).toEqual(['Vue']);
    expect(hasOverlap(['A'], ['a'])).toBe(true);
    expect(hasOverlap(['A'], ['b'])).toBe(false);
  });
});
