import { LEVEL_CONFIGS } from '../config/constants';

/**
 * Target cube color index for a 1-based level number.
 *
 * Preserves the original lookup behavior: levels past the end of LEVEL_CONFIGS
 * (and level 0 or below) fall back to the first color index, 1.
 */
export function targetColorIndexForLevel(level: number): number {
  return LEVEL_CONFIGS[level - 1]?.targetColorIndex ?? 1;
}

/**
 * Number of configured levels.
 */
export function levelConfigCount(): number {
  return LEVEL_CONFIGS.length;
}

/**
 * The level that follows the given 1-based level number.
 */
export function nextLevel(level: number): number {
  return level + 1;
}
