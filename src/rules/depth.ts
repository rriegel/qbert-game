/**
 * Render layering — pure depth decisions for Phaser's display list.
 *
 * Stack (back to front):
 *   cubes (by row) < powerups (by row) < enemies (by row) < player (same row)
 *   < shield aura < disc-ride player < UI
 *
 * Every object class owns a disjoint depth band (DEPTH in
 * config/constants.ts) and is offset by its grid row inside that band, so
 * front rows draw last. Because bands never overlap, two objects of different
 * classes never tie — depth no longer falls back to display-list creation
 * order, which was how powerups ended up above the board in one frame and
 * below it in another depending on what had been created when.
 */
import { DEPTH, DEPTH_ROW_STRIDE, DEPTH_SUBLAYER } from '../config/constants';

/** Pyramid cube: back-to-front within the board band. */
export function cubeDepth(row: number): number {
  return DEPTH.CUBE_BASE + row * DEPTH_ROW_STRIDE;
}

/** Buff powerup (Shield / SlowMo / Paintbrush) on an edge cube. */
export function powerupDepth(row: number): number {
  return DEPTH.POWERUP_BASE + row * DEPTH_ROW_STRIDE;
}

/** Disc platform beside the pyramid (powerup band, above buffs on the row). */
export function diskDepth(row: number): number {
  return powerupDepth(row) + DEPTH_SUBLAYER.DISK;
}

/** Enemy (RedBall / Coily / Slick): above the board and all powerups. */
export function enemyDepth(row: number): number {
  return DEPTH.ENTITY_BASE + row * DEPTH_ROW_STRIDE;
}

/** Player: same band as enemies, above them on the same row. */
export function playerDepth(row: number): number {
  return enemyDepth(row) + DEPTH_SUBLAYER.PLAYER;
}

/** Player shield aura: above every entity. */
export function shieldDepth(): number {
  return DEPTH.SHIELD_BASE;
}

/** Player while a disc-ride tween owns its position. */
export function rideDepth(): number {
  return DEPTH.RIDE_BASE;
}

/** HUD, floating score text, notifications and banners. */
export function uiDepth(): number {
  return DEPTH.UI_BASE;
}
