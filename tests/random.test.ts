import { describe, it, expect } from 'vitest';
import { pickRandomSubset } from '../src/rules/random';

describe('pickRandomSubset', () => {
  it('returns min(count, len) items', () => {
    const result = pickRandomSubset(['a', 'b', 'c', 'd'], 2, () => 0.1);
    expect(result).toHaveLength(2);
  });

  it('count > len returns all items', () => {
    const items = ['a', 'b', 'c'];
    const result = pickRandomSubset(items, 5, () => 0.3);
    expect(result).toHaveLength(items.length);
    expect([...result].sort()).toEqual([...items].sort());
  });

  it('count 0 → []', () => {
    expect(pickRandomSubset(['a', 'b'], 0)).toEqual([]);
  });

  it('negative count → []', () => {
    expect(pickRandomSubset(['a', 'b'], -3)).toEqual([]);
  });

  it('empty input → []', () => {
    expect(pickRandomSubset([], 2)).toEqual([]);
  });

  it('has no duplicates', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f'];
    const seq = [0.9, 0.0, 0.5, 0.99, 0.25];
    const rng = () => seq.shift() ?? 0.5;
    const result = pickRandomSubset(items, 4, rng);
    expect(new Set(result).size).toBe(result.length);
  });

  it('does not mutate the input array', () => {
    const items = ['a', 'b', 'c', 'd'];
    const snapshot = [...items];
    pickRandomSubset(items, 4, () => 0.99);
    expect(items).toEqual(snapshot);
  });

  it('only returns items from the input', () => {
    const items = ['a', 'b', 'c', 'd'];
    const result = pickRandomSubset(items, 3, () => 0.7);
    for (const item of result) {
      expect(items).toContain(item);
    }
  });

  it('is deterministic for a stub rng sequence', () => {
    const seq = [0.5, 0, 0.9];
    const rng = () => seq.shift()!;
    const items = ['a', 'b', 'c', 'd'];

    // i=0: 0 + floor(0.5 * 4) = 2 → pick 'c'; pool becomes ['c','b','a','d']
    // i=1: 1 + floor(0 * 3) = 1 → pick 'b'
    // i=2: 2 + floor(0.9 * 2) = 3 → pick 'd'
    expect(pickRandomSubset(items, 3, rng)).toEqual(['c', 'b', 'd']);
  });

  it('consumes exactly min(count, len) rng draws', () => {
    const seq = [0.5, 0.5, 0.5, 0.5];
    const rng = () => seq.shift() ?? 0;
    pickRandomSubset(['a', 'b', 'c', 'd', 'e'], 2, rng);
    expect(seq).toHaveLength(2);
  });

  it('a constant rng of 0 still returns distinct items', () => {
    const items = ['a', 'b', 'c', 'd'];
    const result = pickRandomSubset(items, 3, () => 0);
    expect(result).toHaveLength(3);
    expect(new Set(result).size).toBe(3);
    expect(result).toEqual(['a', 'b', 'c']);
  });
});
