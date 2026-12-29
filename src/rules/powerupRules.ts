/**
 * Powerup rules — pure, Phaser-free decisions for PowerupManager.
 *
 * Randomness is passed in as explicit numbers so tests are deterministic.
 */

export type PowerupKind = 'shield' | 'slowmo' | 'paintbrush';

/**
 * Choose which powerup spawns from a uniform random value in [0, 1).
 * Shield 67% / SlowMo 16% / Paintbrush 17%.
 */
export function pickPowerupKind(rand: number): PowerupKind {
  if (rand < 0.67) return 'shield';
  if (rand < 0.83) return 'slowmo';
  return 'paintbrush';
}

/**
 * Pick the spawn position for a powerup: an edge cube on the left
 * (col 0) or right (col = row) side of rows 1..5.
 */
export function pickPowerupSpawn(randSide: number, randRow: number): { row: number; col: number } {
  const side = randSide < 0.5 ? 'left' : 'right';
  const row = Math.floor(randRow * 5) + 1; // rows 1-5
  const col = side === 'left' ? 0 : row;
  return { row, col };
}

/**
 * How many extra-life milestones a score has reached.
 */
export function extraLifeMilestone(score: number, milestone: number = 10000): number {
  return Math.floor(score / milestone);
}

/**
 * The milestone to award for, or null when no new one was crossed.
 * A jump across several milestones (e.g. 0 -> 2) yields a single award
 * of the highest milestone, matching the previous behavior.
 */
export function milestoneCrossed(score: number, lastReached: number, milestone: number = 10000): number | null {
  const current = extraLifeMilestone(score, milestone);
  return current > lastReached ? current : null;
}

export type EnemyHitOutcome = 'absorbed' | 'death';

/**
 * What an enemy hit does to the player. A Shield powerup absorbs exactly one
 * hit (the shield lasts until it is hit or the level ends); without one the
 * hit costs a life.
 */
export function enemyHitOutcome(hasShield: boolean): EnemyHitOutcome {
  return hasShield ? 'absorbed' : 'death';
}
