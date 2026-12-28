import { describe, it, expect } from 'vitest';
import {
  Direction,
  GridPosition,
  HopOutcome,
  hopTarget,
  isValidGridPosition,
  resolveHop,
  isDiskTargetFor
} from '../src/rules/movement';

describe('movement rules', () => {
  describe('hopTarget', () => {
    it('moves up-left to (row-1, col-1)', () => {
      expect(hopTarget(2, 1, 'up-left')).toEqual<GridPosition>({ row: 1, col: 0 });
    });

    it('moves up-right to (row-1, col)', () => {
      expect(hopTarget(2, 1, 'up-right')).toEqual<GridPosition>({ row: 1, col: 1 });
    });

    it('moves down-left to (row+1, col)', () => {
      expect(hopTarget(2, 1, 'down-left')).toEqual<GridPosition>({ row: 3, col: 1 });
    });

    it('moves down-right to (row+1, col+1)', () => {
      expect(hopTarget(2, 1, 'down-right')).toEqual<GridPosition>({ row: 3, col: 2 });
    });
  });

  describe('isValidGridPosition', () => {
    it('accepts the apex (0,0)', () => {
      expect(isValidGridPosition(0, 0)).toBe(true);
    });

    it('accepts the bottom-right corner (6,6)', () => {
      expect(isValidGridPosition(6, 6)).toBe(true);
    });

    it('rejects col > row (6,7)', () => {
      expect(isValidGridPosition(6, 7)).toBe(false);
    });

    it('rejects row >= PYRAMID_ROWS (7,0)', () => {
      expect(isValidGridPosition(7, 0)).toBe(false);
    });

    it('rejects negative row (-1,0)', () => {
      expect(isValidGridPosition(-1, 0)).toBe(false);
    });

    it('rejects col > row on the apex row (0,1)', () => {
      expect(isValidGridPosition(0, 1)).toBe(false);
    });

    it('honors a custom row count', () => {
      expect(isValidGridPosition(2, 2, 3)).toBe(true);
      expect(isValidGridPosition(3, 0, 3)).toBe(false);
    });
  });

  describe('resolveHop', () => {
    it('lands on a cube for an interior hop', () => {
      expect(resolveHop(2, 1, 'down-right')).toEqual<HopOutcome>({ kind: 'cube', row: 3, col: 2 });
      expect(resolveHop(2, 1, 'up-left')).toEqual<HopOutcome>({ kind: 'cube', row: 1, col: 0 });
      expect(resolveHop(2, 1, 'up-right')).toEqual<HopOutcome>({ kind: 'cube', row: 1, col: 1 });
      expect(resolveHop(2, 1, 'down-left')).toEqual<HopOutcome>({ kind: 'cube', row: 3, col: 1 });
    });

    it('falls for up-left from the apex (0,0)', () => {
      expect(resolveHop(0, 0, 'up-left')).toEqual<HopOutcome>({ kind: 'fall' });
    });

    it('falls for up-right from the apex (0,0)', () => {
      expect(resolveHop(0, 0, 'up-right')).toEqual<HopOutcome>({ kind: 'fall' });
    });

    it('falls for down-left from the left bottom edge (6,0)', () => {
      expect(resolveHop(6, 0, 'down-left')).toEqual<HopOutcome>({ kind: 'fall' });
    });

    it('falls for down-right from the right bottom edge (6,6)', () => {
      expect(resolveHop(6, 6, 'down-right')).toEqual<HopOutcome>({ kind: 'fall' });
    });

    it('lands on (6,6) for down-right from (5,5)', () => {
      expect(resolveHop(5, 5, 'down-right')).toEqual<HopOutcome>({ kind: 'cube', row: 6, col: 6 });
    });

    it('honors a custom row count', () => {
      expect(resolveHop(2, 0, 'down-left', 3)).toEqual<HopOutcome>({ kind: 'fall' });
      expect(resolveHop(2, 0, 'down-left')).toEqual<HopOutcome>({ kind: 'cube', row: 3, col: 0 });
    });
  });

  describe('isDiskTargetFor', () => {
    const leftDisk = { side: 'left' as const, row: 3 };
    const rightDisk = { side: 'right' as const, row: 4 };

    describe('left disc at row 3', () => {
      it('catches an up-left hop from (3,0)', () => {
        expect(isDiskTargetFor(leftDisk, 3, 0, 'up-left')).toBe(true);
      });

      it('rejects other directions from (3,0)', () => {
        expect(isDiskTargetFor(leftDisk, 3, 0, 'up-right')).toBe(false);
        expect(isDiskTargetFor(leftDisk, 3, 0, 'down-left')).toBe(false);
        expect(isDiskTargetFor(leftDisk, 3, 0, 'down-right')).toBe(false);
      });

      it('rejects up-left hops from other rows', () => {
        expect(isDiskTargetFor(leftDisk, 2, 0, 'up-left')).toBe(false);
        expect(isDiskTargetFor(leftDisk, 4, 0, 'up-left')).toBe(false);
      });

      it('rejects up-left hops from off the left edge', () => {
        expect(isDiskTargetFor(leftDisk, 3, 1, 'up-left')).toBe(false);
      });
    });

    describe('right disc at row 4', () => {
      it('catches an up-right hop from (4,4)', () => {
        expect(isDiskTargetFor(rightDisk, 4, 4, 'up-right')).toBe(true);
      });

      it('rejects other directions from (4,4)', () => {
        expect(isDiskTargetFor(rightDisk, 4, 4, 'up-left')).toBe(false);
        expect(isDiskTargetFor(rightDisk, 4, 4, 'down-left')).toBe(false);
        expect(isDiskTargetFor(rightDisk, 4, 4, 'down-right')).toBe(false);
      });

      it('rejects up-right hops from other rows', () => {
        expect(isDiskTargetFor(rightDisk, 3, 3, 'up-right')).toBe(false);
        expect(isDiskTargetFor(rightDisk, 5, 5, 'up-right')).toBe(false);
      });

      it('rejects up-right hops from inside the right edge', () => {
        expect(isDiskTargetFor(rightDisk, 4, 3, 'up-right')).toBe(false);
      });
    });

    // Compile-time guard: Direction is exported from the rules module.
    it('accepts each Direction value', () => {
      const directions: Direction[] = ['up-left', 'up-right', 'down-left', 'down-right'];
      for (const direction of directions) {
        expect(typeof isDiskTargetFor(leftDisk, 3, 0, direction)).toBe('boolean');
      }
    });
  });
});
