import { describe, it, expect } from 'vitest';
import { PYRAMID_TOP, respawnPositionFor } from '../src/rules/lifeLoss';

describe('lifeLoss rules', () => {
  describe('respawnPositionFor', () => {
    it('respawns on the topmost cube after falling off the pyramid', () => {
      expect(respawnPositionFor('fall', 6, 3)).toEqual({ row: 0, col: 0 });
      expect(respawnPositionFor('fall', 0, 0)).toEqual({ row: 0, col: 0 });
      expect(PYRAMID_TOP).toEqual({ row: 0, col: 0 });
    });

    it('respawns on the exact cube where the player died after an enemy hit', () => {
      expect(respawnPositionFor('enemy', 3, 2)).toEqual({ row: 3, col: 2 });
      expect(respawnPositionFor('enemy', 0, 0)).toEqual({ row: 0, col: 0 });
      expect(respawnPositionFor('enemy', 6, 6)).toEqual({ row: 6, col: 6 });
    });

    it('returns a fresh object every call', () => {
      expect(respawnPositionFor('fall', 2, 1)).not.toBe(PYRAMID_TOP);
      const a = respawnPositionFor('enemy', 2, 1);
      const b = respawnPositionFor('enemy', 2, 1);
      expect(a).not.toBe(b);
    });
  });
});
