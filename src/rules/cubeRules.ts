import { CUBE_COLORS } from '../config/constants';

/**
 * Pure cube rules. Phaser-free — see src/rules/README.md.
 * Reproduces the entity behavior in src/entities/Cube.ts exactly.
 */

export interface CubeState {
  colorIndex: number;
  targetColorIndex: number;
}

/**
 * A cube is complete once it has reached (or passed) its target color index.
 */
export function isCubeComplete(c: CubeState): boolean {
  return c.colorIndex >= c.targetColorIndex;
}

export interface IncrementCubeResult {
  state: CubeState;
  changed: boolean;
}

/**
 * Advance the cube one color step toward its target. Never mutates the input;
 * returns a fresh state object. `changed` is false once the target is reached.
 */
export function incrementCube(c: CubeState): IncrementCubeResult {
  if (c.colorIndex < c.targetColorIndex) {
    return { state: { ...c, colorIndex: c.colorIndex + 1 }, changed: true };
  }
  return { state: { ...c }, changed: false };
}

/**
 * Palette lookup for a color index. Out-of-range indices clamp to the ends of
 * the palette (the entity only clamped the high end; clamping the low end too is
 * a no-op for valid indices).
 */
export function cubeColorFor(colorIndex: number): number {
  const index = Math.max(0, Math.min(colorIndex, CUBE_COLORS.length - 1));
  return CUBE_COLORS[index];
}

/**
 * Shade a color by a percentage: each RGB channel is offset by
 * round(255 * percent / 100) and clamped back to 0..255.
 */
export function shadeColor(color: number, percent: number): number {
  const R = (color >> 16) + Math.round(255 * percent / 100);
  const G = ((color >> 8) & 0x00FF) + Math.round(255 * percent / 100);
  const B = (color & 0x0000FF) + Math.round(255 * percent / 100);

  return (
    (Math.max(0, Math.min(255, R)) << 16) +
    (Math.max(0, Math.min(255, G)) << 8) +
    Math.max(0, Math.min(255, B))
  );
}

/**
 * Total number of cubes in a pyramid of `rows` rows: 1 + 2 + ... + rows.
 */
export function pyramidCubeCount(rows: number): number {
  let total = 0;
  for (let row = 0; row < rows; row++) {
    total += row + 1;
  }
  return total;
}
