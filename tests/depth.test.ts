import { describe, it, expect } from 'vitest';
import { PYRAMID_ROWS } from '../src/config/constants';
import {
  cubeDepth,
  powerupDepth,
  diskDepth,
  enemyDepth,
  playerDepth,
  shieldDepth,
  rideDepth,
  uiDepth
} from '../src/rules/depth';

const ROWS = Array.from({ length: PYRAMID_ROWS }, (_, row) => row);
// Rows an entity can target while leaping off the pyramid (Coily hopOff,
// player fall) or spawn from. They must stay inside their own band too.
const OFF_BOARD_ROWS = [-1, PYRAMID_ROWS];

describe('depth rules', () => {
  describe('inside the board band', () => {
    it('cubes stack back-to-front by row', () => {
      for (const row of ROWS.slice(0, -1)) {
        expect(cubeDepth(row + 1)).toBeGreaterThan(cubeDepth(row));
      }
      expect(cubeDepth(0)).toBe(0);
    });

    it('every cube draws below every powerup, even on off-board rows', () => {
      const cubeRows = [...ROWS, ...OFF_BOARD_ROWS];
      const deepestCube = Math.max(...cubeRows.map(cubeDepth));
      for (const row of cubeRows) {
        expect(deepestCube).toBeLessThan(powerupDepth(row));
      }
    });
  });

  describe('powerup band', () => {
    it('powerups stack by row and sit above the whole pyramid', () => {
      for (const row of ROWS.slice(0, -1)) {
        expect(powerupDepth(row + 1)).toBeGreaterThan(powerupDepth(row));
      }
      for (const row of ROWS) {
        expect(powerupDepth(row)).toBeGreaterThan(cubeDepth(PYRAMID_ROWS - 1));
      }
    });

    it('discs share the powerup band but never tie with a buff powerup', () => {
      for (const row of [...ROWS, ...OFF_BOARD_ROWS]) {
        expect(diskDepth(row)).toBeGreaterThan(powerupDepth(row));
        // Stays in the powerup band, below every entity row.
        expect(diskDepth(row)).toBeLessThan(enemyDepth(-1));
      }
    });
  });

  describe('entity band', () => {
    it('enemies stack by row above every powerup', () => {
      for (const row of ROWS.slice(0, -1)) {
        expect(enemyDepth(row + 1)).toBeGreaterThan(enemyDepth(row));
      }
      const powerupRows = [...ROWS, ...OFF_BOARD_ROWS];
      const highestPowerup = Math.max(...powerupRows.map(powerupDepth), ...powerupRows.map(diskDepth));
      for (const row of [...ROWS, ...OFF_BOARD_ROWS]) {
        expect(enemyDepth(row)).toBeGreaterThan(highestPowerup);
      }
    });

    it('the player is above enemies on the same row and never ties', () => {
      for (const row of [...ROWS, ...OFF_BOARD_ROWS]) {
        expect(playerDepth(row)).toBeGreaterThan(enemyDepth(row));
      }
    });

    it('a row in front draws above the row behind, for player and enemy alike', () => {
      for (const row of ROWS.slice(0, -1)) {
        expect(enemyDepth(row + 1)).toBeGreaterThan(playerDepth(row));
      }
    });
  });

  describe('overlay bands', () => {
    it('shield aura, ride and UI stack above every entity', () => {
      const entityRows = [...ROWS, ...OFF_BOARD_ROWS];
      const topEntity = Math.max(...entityRows.map(playerDepth), ...entityRows.map(enemyDepth));

      expect(shieldDepth()).toBeGreaterThan(topEntity);
      expect(rideDepth()).toBeGreaterThan(shieldDepth());
      expect(uiDepth()).toBeGreaterThan(rideDepth());
    });

    it('returns finite numbers', () => {
      for (const value of [
        ...ROWS.map(cubeDepth),
        ...ROWS.map(powerupDepth),
        ...ROWS.map(diskDepth),
        ...ROWS.map(enemyDepth),
        ...ROWS.map(playerDepth),
        shieldDepth(),
        rideDepth(),
        uiDepth()
      ]) {
        expect(Number.isFinite(value)).toBe(true);
      }
    });
  });
});
