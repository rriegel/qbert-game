/**
 * Enemy rules — pure, Phaser-free decisions extracted from EnemyManager and Enemy.
 *
 * Every function here reproduces the behavior that existed inline before the
 * extraction, including the surprising bits (see pickEnemySpawn side mapping and
 * CollisionGate's initial grace window). Suspected bugs are reported, not fixed
 * here.
 */

export type EnemyKind = 'redball' | 'coily' | 'slick';

export interface EnemySpawn {
  kind: EnemyKind;
  row: number;
  col: number;
}

// Spawn timing
export const ENEMY_SPAWN_BASE_INTERVAL_MS = 5000;
export const ENEMY_SPAWN_MIN_INTERVAL_MS = 2000;
export const ENEMY_SPAWN_INTERVAL_STEP_MS = 500;

// Spawn thresholds
export const SLICK_MIN_LEVEL = 3;
export const SLICK_MAX_RAND = 0.3;
export const COILY_MIN_LEVEL = 2;
export const COILY_MAX_RAND = 0.6;
export const SLICK_ROW = 6;
export const SLICK_LEFT_COL = 0;
export const SLICK_RIGHT_COL = 6;
export const SLICK_SIDE_THRESHOLD = 0.5;

// Collision gating
export const COLLISION_COOLDOWN_MS = 5000;
export const MIN_FRAMES_BETWEEN_COLLISIONS = 120;
export const INITIAL_FRAMES_SINCE_COLLISION = 999;

/**
 * Delay between enemy spawns for a level. Faster at higher levels, floored at 2s.
 */
export function spawnIntervalForLevel(level: number): number {
  return Math.max(
    ENEMY_SPAWN_MIN_INTERVAL_MS,
    ENEMY_SPAWN_BASE_INTERVAL_MS - (level - 1) * ENEMY_SPAWN_INTERVAL_STEP_MS
  );
}

/**
 * Decide which enemy to spawn and where, for a level and two random draws.
 * `rand` selects the enemy kind, `sideRand` selects Slick's side.
 */
export function pickEnemySpawn(level: number, rand: number, sideRand: number): EnemySpawn {
  if (level >= SLICK_MIN_LEVEL && rand < SLICK_MAX_RAND) {
    // Spawn Slick from bottom (randomly left or right)
    const col = sideRand > SLICK_SIDE_THRESHOLD ? SLICK_LEFT_COL : SLICK_RIGHT_COL;
    return { kind: 'slick', row: SLICK_ROW, col };
  }
  if (level >= COILY_MIN_LEVEL && rand < COILY_MAX_RAND) {
    // Spawn Coily from top (row 0, col 0) - egg bounces down
    return { kind: 'coily', row: 0, col: 0 };
  }
  // Spawn Red Ball from top
  return { kind: 'redball', row: 0, col: 0 };
}

/**
 * Hop duration for an enemy at a given speed multiplier (0.5 = half speed = twice as long).
 */
export function enemyHopDuration(baseMs: number, speedMultiplier: number): number {
  return baseMs / speedMultiplier;
}

export interface CollisionGateOptions {
  cooldownMs?: number;
  minFrames?: number;
}

/**
 * Time + frame based gate for player-vs-enemy collisions.
 *
 * Initial state mirrors the original EnemyManager fields: lastCollisionTime = 0 and
 * framesSinceCollision = 999, which means nothing is accepted at scene time 0 — the
 * first collision can only land once `now > cooldownMs`.
 */
export class CollisionGate {
  public readonly cooldownMs: number;
  public readonly minFrames: number;
  private lastCollision: number = 0;
  private frames: number = INITIAL_FRAMES_SINCE_COLLISION;

  constructor(opts: CollisionGateOptions = {}) {
    this.cooldownMs = opts.cooldownMs ?? COLLISION_COOLDOWN_MS;
    this.minFrames = opts.minFrames ?? MIN_FRAMES_BETWEEN_COLLISIONS;
  }

  tick(): void {
    this.frames++;
  }

  canAccept(now: number): boolean {
    return now - this.lastCollision > this.cooldownMs && this.frames >= this.minFrames;
  }

  accept(now: number): void {
    this.lastCollision = now;
    this.frames = 0;
  }

  reset(now: number): void {
    this.accept(now);
  }

  get framesSinceCollision(): number {
    return this.frames;
  }

  get lastCollisionTime(): number {
    return this.lastCollision;
  }
}
