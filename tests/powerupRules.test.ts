import { describe, it, expect } from 'vitest';
import {
  pickPowerupKind,
  pickPowerupSpawn,
  extraLifeMilestone,
  milestoneCrossed,
  enemyHitOutcome
} from '../src/rules/powerupRules';
import { isValidPosition } from '../src/utils/Isometric';

describe('powerupRules', () => {
  describe('pickPowerupKind', () => {
    it('0 → shield', () => {
      expect(pickPowerupKind(0)).toBe('shield');
    });

    it('0.5 → shield', () => {
      expect(pickPowerupKind(0.5)).toBe('shield');
    });

    it('0.669 → shield', () => {
      expect(pickPowerupKind(0.669)).toBe('shield');
    });

    it('0.67 → slowmo', () => {
      expect(pickPowerupKind(0.67)).toBe('slowmo');
    });

    it('0.82 → slowmo', () => {
      expect(pickPowerupKind(0.82)).toBe('slowmo');
    });

    it('0.83 → paintbrush', () => {
      expect(pickPowerupKind(0.83)).toBe('paintbrush');
    });

    it('0.99 → paintbrush', () => {
      expect(pickPowerupKind(0.99)).toBe('paintbrush');
    });
  });

  describe('pickPowerupSpawn', () => {
    it('randSide 0.0 → left (col 0), row 1', () => {
      expect(pickPowerupSpawn(0.0, 0)).toEqual({ row: 1, col: 0 });
    });

    it('randSide 0.49 → left (col 0)', () => {
      expect(pickPowerupSpawn(0.49, 0.5)).toEqual({ row: 3, col: 0 });
    });

    it('randSide 0.5 → right (col = row)', () => {
      expect(pickPowerupSpawn(0.5, 0.5)).toEqual({ row: 3, col: 3 });
    });

    it('randSide 0.99 → right (col = row)', () => {
      expect(pickPowerupSpawn(0.99, 0)).toEqual({ row: 1, col: 1 });
    });

    it('randRow 0 → row 1', () => {
      expect(pickPowerupSpawn(0.0, 0).row).toBe(1);
    });

    it('randRow 0.999999 → row 5', () => {
      expect(pickPowerupSpawn(0.0, 0.999999).row).toBe(5);
    });

    it('left spawns always use col 0', () => {
      for (const randRow of [0, 0.1, 0.49, 0.75, 0.999999]) {
        const pos = pickPowerupSpawn(0.0, randRow);
        expect(pos.col).toBe(0);
      }
    });

    it('right spawns always use col = row', () => {
      for (const randRow of [0, 0.1, 0.49, 0.75, 0.999999]) {
        const pos = pickPowerupSpawn(0.99, randRow);
        expect(pos.col).toBe(pos.row);
      }
    });

    it('every spawn lands on a valid pyramid position in rows 1..5', () => {
      for (const randSide of [0, 0.25, 0.49, 0.5, 0.75, 0.99]) {
        for (const randRow of [0, 0.1, 0.25, 0.5, 0.75, 0.999999]) {
          const { row, col } = pickPowerupSpawn(randSide, randRow);
          expect(row).toBeGreaterThanOrEqual(1);
          expect(row).toBeLessThanOrEqual(5);
          expect(col === 0 || col === row).toBe(true);
          expect(isValidPosition(row, col)).toBe(true);
        }
      }
    });
  });

  describe('extraLifeMilestone', () => {
    it('0 → 0', () => {
      expect(extraLifeMilestone(0)).toBe(0);
    });

    it('9999 → 0', () => {
      expect(extraLifeMilestone(9999)).toBe(0);
    });

    it('10000 → 1', () => {
      expect(extraLifeMilestone(10000)).toBe(1);
    });

    it('19999 → 1', () => {
      expect(extraLifeMilestone(19999)).toBe(1);
    });

    it('20000 → 2', () => {
      expect(extraLifeMilestone(20000)).toBe(2);
    });

    it('25000 → 2', () => {
      expect(extraLifeMilestone(25000)).toBe(2);
    });

    it('custom milestone 5000: 10000 → 2', () => {
      expect(extraLifeMilestone(10000, 5000)).toBe(2);
    });
  });

  describe('milestoneCrossed', () => {
    it('(10000, 0) → 1', () => {
      expect(milestoneCrossed(10000, 0)).toBe(1);
    });

    it('(10000, 1) → null', () => {
      expect(milestoneCrossed(10000, 1)).toBeNull();
    });

    it('(9999, 0) → null', () => {
      expect(milestoneCrossed(9999, 0)).toBeNull();
    });

    it('(25000, 0) → 2 (single award)', () => {
      expect(milestoneCrossed(25000, 0)).toBe(2);
    });

    it('(20000, 1) → 2', () => {
      expect(milestoneCrossed(20000, 1)).toBe(2);
    });
  });

  describe('enemyHitOutcome', () => {
    it('a shield absorbs one enemy hit', () => {
      expect(enemyHitOutcome(true)).toBe('absorbed');
    });

    it('without a shield an enemy hit costs a life', () => {
      expect(enemyHitOutcome(false)).toBe('death');
    });
  });
});
