/**
 * Life-loss and respawn rules — pure, Phaser-free decisions for GameScene.
 *
 * Classic Q*bert recovery:
 *  - falling off the pyramid: respawn on the topmost cube (0, 0);
 *  - hitting an enemy: respawn on the exact cube where the player died.
 * In both cases the life-loss handler clears every active enemy from the
 * board and leaves the pyramid (cube colors) untouched.
 */

export type DeathCause = 'fall' | 'enemy';

/** Topmost cube of the pyramid — the fall-death respawn point. */
export const PYRAMID_TOP = { row: 0, col: 0 } as const;

/**
 * Grid position the player respawns at after losing a life.
 * Always returns a fresh object so callers cannot alias the top constant.
 */
export function respawnPositionFor(
  cause: DeathCause,
  deathRow: number,
  deathCol: number
): { row: number; col: number } {
  if (cause === 'enemy') {
    return { row: deathRow, col: deathCol };
  }
  return { row: PYRAMID_TOP.row, col: PYRAMID_TOP.col };
}
