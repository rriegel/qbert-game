/**
 * Movement rules — pure, Phaser-free decisions extracted from Player, Disk and
 * Isometric. Reproduces the pre-extraction behavior exactly, including the
 * Player's hardcoded row limit (now PYRAMID_ROWS, whose value is 7) and the
 * disk-target rules (only the outward edge hop catches).
 */
import { PYRAMID_ROWS } from '../config/constants';

export type Direction = 'up-left' | 'up-right' | 'down-left' | 'down-right';

export interface GridPosition {
  row: number;
  col: number;
}

/**
 * Check if a grid position is valid (on the pyramid).
 * Row must be in [0, rows); column must be in [0, row].
 */
export function isValidGridPosition(row: number, col: number, rows: number = PYRAMID_ROWS): boolean {
  return row >= 0 && row < rows && col >= 0 && col <= row;
}

/**
 * Grid position reached by hopping one step in the given direction.
 */
export function hopTarget(row: number, col: number, direction: Direction): GridPosition {
  switch (direction) {
    case 'up-left':
      return { row: row - 1, col: col - 1 };
    case 'up-right':
      return { row: row - 1, col };
    case 'down-left':
      return { row: row + 1, col };
    case 'down-right':
      return { row: row + 1, col: col + 1 };
  }
}

export type HopOutcome =
  | { kind: 'cube'; row: number; col: number }
  | { kind: 'fall' };

/**
 * Resolve a hop: either it lands on a cube (target is on the pyramid) or the
 * player falls off the edge. Falling is where disk-landing checks happen.
 */
export function resolveHop(
  row: number,
  col: number,
  direction: Direction,
  rows: number = PYRAMID_ROWS
): HopOutcome {
  const target = hopTarget(row, col, direction);
  if (isValidGridPosition(target.row, target.col, rows)) {
    return { kind: 'cube', row: target.row, col: target.col };
  }
  return { kind: 'fall' };
}

/**
 * Should a player hopping off an edge in this direction land on this disc?
 * Only the genuinely outward hop counts — the other directions land on valid
 * cubes inside the pyramid and must NOT catch.
 * Left edge (col=0): outward = up-left. Right edge (col=row): outward = up-right.
 */
export function isDiskTargetFor(
  disk: { side: 'left' | 'right'; row: number },
  fromRow: number,
  fromCol: number,
  direction: Direction
): boolean {
  if (disk.side === 'left') {
    return fromCol === 0 && fromRow === disk.row && direction === 'up-left';
  }
  return fromCol === fromRow && fromRow === disk.row && direction === 'up-right';
}
