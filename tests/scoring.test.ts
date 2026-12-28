import { describe, it, expect } from 'vitest';
import {
  COMBO_CAP,
  applyCubeScore,
  enemyDefeatScore,
  initialScoreState,
  levelBonus,
  resetCombo
} from '../src/rules/scoring';

describe('scoring rules', () => {
  it('starts at zero score and zero combo', () => {
    expect(initialScoreState()).toEqual({ score: 0, combo: 0 });
  });

  describe('applyCubeScore', () => {
    it('awards 25 points for the first cube at 1x', () => {
      const result = applyCubeScore({ score: 0, combo: 0 });
      expect(result.points).toBe(25);
      expect(result.multiplier).toBe(1);
      expect(result.state).toEqual({ score: 25, combo: 1 });
    });

    it('scales the multiplier with the combo up to the cap', () => {
      let state = initialScoreState();
      const points: number[] = [];
      const multipliers: number[] = [];

      for (let i = 0; i < 5; i++) {
        const result = applyCubeScore(state);
        state = result.state;
        points.push(result.points);
        multipliers.push(result.multiplier);
      }

      expect(points).toEqual([25, 50, 75, 100, 100]);
      expect(multipliers).toEqual([1, 2, 3, 4, 4]);
    });

    it('keeps counting the combo past the cap while the multiplier stays capped', () => {
      const result = applyCubeScore({ score: 0, combo: COMBO_CAP });
      expect(result.state.combo).toBe(COMBO_CAP + 1);
      expect(result.multiplier).toBe(COMBO_CAP);
      expect(result.points).toBe(25 * COMBO_CAP);
    });

    it('accumulates score across consecutive cubes', () => {
      let state = initialScoreState();
      for (let i = 0; i < 5; i++) {
        state = applyCubeScore(state).state;
      }
      expect(state).toEqual({ score: 350, combo: 5 });
    });

    it('does not mutate the input state', () => {
      const state = { score: 100, combo: 2 };
      const result = applyCubeScore(state);
      expect(state).toEqual({ score: 100, combo: 2 });
      expect(result.state).not.toBe(state);
    });
  });

  describe('resetCombo', () => {
    it('resets the combo but keeps the score', () => {
      const state = { score: 350, combo: 5 };
      const reset = resetCombo(state);
      expect(reset).toEqual({ score: 350, combo: 0 });
      expect(state).toEqual({ score: 350, combo: 5 });
    });

    it('makes the next cube score 1x again', () => {
      const afterReset = resetCombo({ score: 100, combo: 3 });
      const result = applyCubeScore(afterReset);
      expect(result.multiplier).toBe(1);
      expect(result.points).toBe(25);
    });
  });

  describe('levelBonus', () => {
    it('scales with the level', () => {
      expect(levelBonus(1)).toBe(250);
      expect(levelBonus(3)).toBe(750);
      expect(levelBonus(10)).toBe(2500);
    });

    it('is zero for level 0', () => {
      expect(levelBonus(0)).toBe(0);
    });
  });

  describe('enemyDefeatScore', () => {
    it('defaults to one enemy at 500 points', () => {
      expect(enemyDefeatScore()).toBe(500);
      expect(enemyDefeatScore(1)).toBe(500);
    });

    it('multiplies by the number of enemies defeated', () => {
      expect(enemyDefeatScore(3)).toBe(1500);
      expect(enemyDefeatScore(0)).toBe(0);
    });
  });
});
