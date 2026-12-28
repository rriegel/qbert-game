import { describe, it, expect } from 'vitest';
import {
  isCubeComplete,
  incrementCube,
  cubeColorFor,
  shadeColor,
  pyramidCubeCount
} from '../src/rules/cubeRules';
import { CUBE_COLORS, PYRAMID_ROWS } from '../src/config/constants';

describe('cubeRules', () => {
  describe('isCubeComplete', () => {
    it('false below target', () => {
      expect(isCubeComplete({ colorIndex: 0, targetColorIndex: 1 })).toBe(false);
    });

    it('true at target', () => {
      expect(isCubeComplete({ colorIndex: 1, targetColorIndex: 1 })).toBe(true);
    });

    it('true past target', () => {
      expect(isCubeComplete({ colorIndex: 2, targetColorIndex: 1 })).toBe(true);
    });
  });

  describe('incrementCube', () => {
    it('target 1: one change then no change', () => {
      const start = { colorIndex: 0, targetColorIndex: 1 };
      const first = incrementCube(start);
      expect(first.changed).toBe(true);
      expect(first.state.colorIndex).toBe(1);

      const second = incrementCube(first.state);
      expect(second.changed).toBe(false);
      expect(second.state.colorIndex).toBe(1);
    });

    it('target 3: three increments then false', () => {
      let state = { colorIndex: 0, targetColorIndex: 3 };
      expect(incrementCube(state).changed).toBe(true);
      state = incrementCube(state).state;
      expect(state.colorIndex).toBe(1);

      expect(incrementCube(state).changed).toBe(true);
      state = incrementCube(state).state;
      expect(state.colorIndex).toBe(2);

      expect(incrementCube(state).changed).toBe(true);
      state = incrementCube(state).state;
      expect(state.colorIndex).toBe(3);

      const final = incrementCube(state);
      expect(final.changed).toBe(false);
      expect(final.state.colorIndex).toBe(3);
    });

    it('does not mutate the input state', () => {
      const start = { colorIndex: 0, targetColorIndex: 3 };
      incrementCube(start);
      expect(start).toEqual({ colorIndex: 0, targetColorIndex: 3 });
    });

    it('does not mutate the input state when already complete', () => {
      const start = { colorIndex: 3, targetColorIndex: 3 };
      incrementCube(start);
      expect(start).toEqual({ colorIndex: 3, targetColorIndex: 3 });
    });

    it('returns a new state object', () => {
      const start = { colorIndex: 0, targetColorIndex: 1 };
      const result = incrementCube(start);
      expect(result.state).not.toBe(start);
      expect(result.state).toEqual({ colorIndex: 1, targetColorIndex: 1 });
    });

    it('returns a new state object when already complete', () => {
      const start = { colorIndex: 1, targetColorIndex: 1 };
      const result = incrementCube(start);
      expect(result.state).not.toBe(start);
      expect(result.state).toEqual({ colorIndex: 1, targetColorIndex: 1 });
    });
  });

  describe('cubeColorFor', () => {
    it('maps 0..3 to the palette in order', () => {
      expect(cubeColorFor(0)).toBe(CUBE_COLORS[0]);
      expect(cubeColorFor(1)).toBe(CUBE_COLORS[1]);
      expect(cubeColorFor(2)).toBe(CUBE_COLORS[2]);
      expect(cubeColorFor(3)).toBe(CUBE_COLORS[3]);
    });

    it('clamps high indices to the last palette entry', () => {
      expect(cubeColorFor(5)).toBe(CUBE_COLORS[CUBE_COLORS.length - 1]);
      expect(cubeColorFor(99)).toBe(CUBE_COLORS[CUBE_COLORS.length - 1]);
    });

    it('clamps negative indices to the first palette entry', () => {
      expect(cubeColorFor(-1)).toBe(CUBE_COLORS[0]);
    });
  });

  describe('shadeColor', () => {
    it('shadeColor(0x000000, -30) → 0 (clamped)', () => {
      expect(shadeColor(0x000000, -30)).toBe(0);
    });

    it('shadeColor(0xffffff, -30) → 0xb3b3b3', () => {
      // Math.round(255 * -30 / 100) = Math.round(-76.5) = -76, so 255 - 76 = 179 = 0xb3.
      expect(shadeColor(0xffffff, -30)).toBe(0xb3b3b3);
    });

    it('shadeColor(0xffffff, 50) stays 0xffffff (clamped high)', () => {
      expect(shadeColor(0xffffff, 50)).toBe(0xffffff);
    });

    it('shadeColor(0x000000, 10) → 0x1a1a1a', () => {
      // Math.round(255 * 10 / 100) = Math.round(25.5) = 26 = 0x1a per channel.
      expect(shadeColor(0x000000, 10)).toBe(0x1a1a1a);
    });

    it('darkens the palette colors exactly as the entity did', () => {
      expect(shadeColor(CUBE_COLORS[0], -30)).toBe(0x4aa7);
      expect(shadeColor(CUBE_COLORS[0], -50)).toBe(0x1774);
      expect(shadeColor(CUBE_COLORS[1], -30)).toBe(0xb37500);
      expect(shadeColor(CUBE_COLORS[2], -30)).toBe(0x6304);
      expect(shadeColor(CUBE_COLORS[3], -50)).toBe(0x1d0031);
    });
  });

  describe('pyramidCubeCount', () => {
    it('1 row → 1', () => {
      expect(pyramidCubeCount(1)).toBe(1);
    });

    it('7 rows → 28', () => {
      expect(pyramidCubeCount(7)).toBe(28);
    });

    it('0 rows → 0', () => {
      expect(pyramidCubeCount(0)).toBe(0);
    });

    it('matches PYRAMID_ROWS total', () => {
      expect(pyramidCubeCount(PYRAMID_ROWS)).toBe(28);
    });
  });
});
