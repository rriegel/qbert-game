/**
 * Input mapping rules — pure, Phaser-free. Maps key state to the hop direction
 * the player intends, using the visual diamond layout:
 * - Up arrow / W    → up-right (↗)
 * - Left arrow / A  → up-left (↖)
 * - Down arrow / S  → down-left (↙)
 * - Right arrow / D → down-right (↘)
 * Precedence matches the original if-chain: up → left → down → right.
 */
import { Direction } from './movement';

export type { Direction } from './movement';

export interface KeyState {
  isDown: boolean;
}

export interface InputKeys {
  up: KeyState;
  left: KeyState;
  down: KeyState;
  right: KeyState;
  W: KeyState;
  A: KeyState;
  S: KeyState;
  D: KeyState;
}

/**
 * Direction from the current key state, or null when nothing is pressed.
 */
export function directionFromKeys(keys: InputKeys): Direction | null {
  if (keys.up.isDown || keys.W.isDown) return 'up-right';
  if (keys.left.isDown || keys.A.isDown) return 'up-left';
  if (keys.down.isDown || keys.S.isDown) return 'down-left';
  if (keys.right.isDown || keys.D.isDown) return 'down-right';
  return null;
}
