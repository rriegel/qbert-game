import Phaser from 'phaser';
import { directionFromKeys } from '../rules/input';
import type { Direction, InputKeys } from '../rules/input';

export type { Direction } from '../rules/input';

const NOT_DOWN = { isDown: false };

export class InputSystem {
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: { W: Phaser.Input.Keyboard.Key; A: Phaser.Input.Keyboard.Key; S: Phaser.Input.Keyboard.Key; D: Phaser.Input.Keyboard.Key };

  constructor(scene: Phaser.Scene) {
    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      this.wasd = scene.input.keyboard.addKeys({
        W: Phaser.Input.Keyboard.KeyCodes.W,
        A: Phaser.Input.Keyboard.KeyCodes.A,
        S: Phaser.Input.Keyboard.KeyCodes.S,
        D: Phaser.Input.Keyboard.KeyCodes.D
      }) as typeof this.wasd;
    }
  }

  /**
   * Get the direction the player wants to move, or null if no input.
   * Arrow keys and WASD both work.
   * 
   * Mapping (matches visual diamond pattern):
   * - Up arrow / W → up-right (↗)
   * - Left arrow / A → up-left (↖)
   * - Down arrow / S → down-left (↙)
   * - Right arrow / D → down-right (↘)
   */
  getDirection(): Direction | null {
    const keys: InputKeys = {
      up: this.cursors?.up ?? NOT_DOWN,
      left: this.cursors?.left ?? NOT_DOWN,
      down: this.cursors?.down ?? NOT_DOWN,
      right: this.cursors?.right ?? NOT_DOWN,
      W: this.wasd?.W ?? NOT_DOWN,
      A: this.wasd?.A ?? NOT_DOWN,
      S: this.wasd?.S ?? NOT_DOWN,
      D: this.wasd?.D ?? NOT_DOWN
    };
    return directionFromKeys(keys);
  }
}
