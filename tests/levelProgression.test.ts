import { describe, it, expect } from 'vitest';
import {
  targetColorIndexForLevel,
  levelConfigCount,
  nextLevel,
} from '../src/rules/levelProgression';

describe('level progression rules', () => {
  it('maps levels 1..5 to their configured target color indices', () => {
    expect(targetColorIndexForLevel(1)).toBe(1);
    expect(targetColorIndexForLevel(2)).toBe(2);
    expect(targetColorIndexForLevel(3)).toBe(3);
    expect(targetColorIndexForLevel(4)).toBe(1);
    expect(targetColorIndexForLevel(5)).toBe(2);
  });

  it('falls back to color index 1 for levels outside the configured range', () => {
    expect(targetColorIndexForLevel(0)).toBe(1);
    expect(targetColorIndexForLevel(6)).toBe(1);
    expect(targetColorIndexForLevel(7)).toBe(1);
    expect(targetColorIndexForLevel(100)).toBe(1);
  });

  it('reports the configured level count', () => {
    expect(levelConfigCount()).toBe(5);
  });

  it('increments the level number', () => {
    expect(nextLevel(1)).toBe(2);
    expect(nextLevel(5)).toBe(6);
  });
});
