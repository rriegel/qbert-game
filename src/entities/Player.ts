import Phaser from 'phaser';
import { gridToScreen } from '../utils/Isometric';
import { Direction, resolveHop } from '../rules/movement';
import { playerDepth, shieldDepth } from '../rules/depth';

/**
 * Result of a hop: `landed` on a cube / `fell` off the edge of the pyramid /
 * `ride` finished a disc ride to the top cube. The scene uses this — not
 * sprite alpha — to decide whether a life was lost, and treats `ride`
 * specially because the landing position is forced.
 */
export type HopOutcome = 'landed' | 'fell' | 'ride';

export class Player {
  public row: number;
  public col: number;
  public graphics: Phaser.GameObjects.Graphics;
  public screenX: number;
  public screenY: number;
  public isHopping: boolean = false;
  public hasShield: boolean = false;
  public powerupManager: any = null; // Will be set by GameScene
  
  private scene: Phaser.Scene;
  private shieldGraphics?: Phaser.GameObjects.Graphics;
  private shieldTween?: Phaser.Tweens.Tween;

  constructor(scene: Phaser.Scene, startRow: number = 0, startCol: number = 0) {
    this.scene = scene;
    this.row = startRow;
    this.col = startCol;

    const screenPos = gridToScreen(this.row, this.col);
    this.screenX = screenPos.x;
    this.screenY = screenPos.y;

    this.graphics = scene.add.graphics();
    this.graphics.setDepth(playerDepth(this.row));
    this.render();
  }

  /**
   * Move Q*bert's sprite to a screen position, keeping the shield aura glued
   * to it. Every visual move (hop, fall, disc ride) goes through here.
   */
  moveSpriteTo(x: number, y: number): void {
    this.graphics.setPosition(x, y);
    if (this.shieldGraphics && this.hasShield) {
      this.shieldGraphics.setPosition(x, y);
    }
  }

  /**
   * Activate shield (protects from one enemy hit)
   */
  activateShield(): void {
    this.hasShield = true;
    
    // Replace any previous aura (and stop its loop) so two pulsing tweens
    // can never fight over the same glow graphics.
    if (this.shieldGraphics) {
      this.shieldGraphics.destroy();
      this.shieldGraphics = undefined;
    }
    this.shieldTween?.stop();
    this.shieldGraphics = this.scene.add.graphics();
    // Overlay band: above every entity, below rides and UI.
    this.shieldGraphics.setDepth(shieldDepth());
    this.shieldGraphics.setPosition(this.screenX, this.screenY);
    
    // Pulsing cyan glow around player
    this.shieldTween = this.scene.tweens.addCounter({
      from: 0,
      to: Math.PI * 2,
      duration: 1000,
      repeat: -1,
      onUpdate: (tween) => {
        if (!this.hasShield || !this.shieldGraphics) return;
        
        const phase = tween.getValue() ?? 0;
        const alpha = Math.sin(phase) * 0.3 + 0.5;
        
        this.shieldGraphics.clear();
        this.shieldGraphics.fillStyle(0x03A9F4, alpha);
        this.shieldGraphics.fillCircle(0, -20, 22);
        this.shieldGraphics.lineStyle(2, 0xFFFFFF, 0.8);
        this.shieldGraphics.strokeCircle(0, -20, 22);
        
        // Track the sprite's current position (mid-hop included).
        this.shieldGraphics.setPosition(this.graphics.x, this.graphics.y);
      }
    });
  }

  /**
   * Consume shield (called when hit by enemy)
   */
  consumeShield(): void {
    this.hasShield = false;
    this.shieldTween?.stop();
    this.shieldTween = undefined;
    if (this.shieldGraphics) {
      this.shieldGraphics.destroy();
      this.shieldGraphics = undefined;
    }
  }

  /**
   * Render Q*bert as a simple orange circle (geometric placeholder)
   */
  render() {
    this.graphics.clear();

    // Body - orange circle
    this.graphics.fillStyle(0xff6600, 1);
    this.graphics.fillCircle(0, -20, 16);

    // Eyes - white circles
    this.graphics.fillStyle(0xffffff, 1);
    this.graphics.fillCircle(-6, -24, 5);
    this.graphics.fillCircle(6, -24, 5);

    // Pupils - black dots
    this.graphics.fillStyle(0x000000, 1);
    this.graphics.fillCircle(-5, -23, 2);
    this.graphics.fillCircle(7, -23, 2);

    // Nose/snout - small orange triangle
    this.graphics.fillStyle(0xff6600, 1);
    this.graphics.fillTriangle(-4, -18, 4, -18, 0, -12);

    this.moveSpriteTo(this.screenX, this.screenY);
  }

  /**
   * Update screen position from grid coordinates
   */
  updatePosition() {
    const screenPos = gridToScreen(this.row, this.col);
    this.screenX = screenPos.x;
    this.screenY = screenPos.y;
    this.graphics.setDepth(playerDepth(this.row));
    this.moveSpriteTo(this.screenX, this.screenY);
  }

  /**
   * Hop in the given direction with a parabolic arc animation.
   * Returns true if hop started, false if already hopping.
   */
  hop(direction: Direction, onComplete?: (outcome: HopOutcome) => void): boolean {
    if (this.isHopping) return false;
    
    this.isHopping = true;
    
    // Resolve the target grid position (or off-pyramid fall) via movement rules
    const outcome = resolveHop(this.row, this.col, direction);
    
    // Check if target is valid
    if (outcome.kind === 'fall') {
      // Check if there's a disk to land on
      if (this.powerupManager) {
        const disk = this.powerupManager.checkDiskLanding(this.row, this.col, direction);
        if (disk) {
          // Hop to the disk and teleport to top
          this.hopToDisk(disk, onComplete);
          return true;
        }
      }
      // Fall off the edge
      this.fall(direction, () => onComplete?.('fell'));
      return true;
    }
    
    const targetRow = outcome.row;
    const targetCol = outcome.col;
    
    // Adopt the target row's depth for the whole hop so the landing row
    // determines occlusion (no stale depth while airborne).
    this.graphics.setDepth(playerDepth(targetRow));
    
    // Get target screen position
    const targetScreen = gridToScreen(targetRow, targetCol);
    const startX = this.screenX;
    const startY = this.screenY;
    const dx = targetScreen.x - startX;
    const dy = targetScreen.y - startY;
    
    // Parabolic hop animation (300ms)
    const duration = 300;
    const hopHeight = 60; // pixels up at peak
    
    this.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration,
      ease: 'Sine.easeInOut',
      onUpdate: (tween) => {
        const t = tween.getValue() ?? 0;
        // Horizontal: linear interpolation
        const x = startX + dx * t;
        // Vertical: parabolic arc (goes up then down)
        const arcOffset = -4 * hopHeight * t * (1 - t);
        const y = startY + dy * t + arcOffset;
        
        this.moveSpriteTo(x, y);
      },
      onComplete: () => {
        // Update grid position
        this.row = targetRow;
        this.col = targetCol;
        this.updatePosition();
        this.isHopping = false;
        onComplete?.('landed');
      }
    });
    
    return true;
  }

  /**
   * Hop to a disk and teleport to top
   */
  private hopToDisk(disk: any, onComplete?: (outcome: HopOutcome) => void) {
    this.isHopping = true;
    
    // Get disk screen position
    const targetScreen = { x: disk.screenX, y: disk.screenY };
    const startX = this.screenX;
    const startY = this.screenY;
    const dx = targetScreen.x - startX;
    const dy = targetScreen.y - startY;
    
    // Parabolic hop animation
    const duration = 300;
    const hopHeight = 60;
    
    this.scene.tweens.addCounter({
      from: 0,
      to: 1,
      duration,
      ease: 'Sine.easeInOut',
      onUpdate: (tween) => {
        const t = tween.getValue() ?? 0;
        const x = startX + dx * t;
        const arcOffset = -4 * hopHeight * t * (1 - t);
        const y = startY + dy * t + arcOffset;
        
        this.moveSpriteTo(x, y);
      },
      onComplete: () => {
        // Landed on the disc — stand on it, then ride to the top.
        // isHopping stays true (input locked) until the ride completes.
        this.powerupManager.collectDisk(disk, this, () => {
          this.isHopping = false;
          onComplete?.('ride');
        });
      }
    });
  }

  /**
   * Fall off the edge of the pyramid
   */
  private fall(direction: Direction, onComplete?: () => void) {
    // Continue in the direction but fall downward
    const fallDistance = 200;
    const startX = this.screenX;
    const startY = this.screenY;
    
    // Determine fall direction offset
    let offsetX = 0;
    let offsetY = fallDistance;
    
    switch (direction) {
      case 'up-left':
        offsetX = -40;
        break;
      case 'up-right':
        offsetX = 40;
        break;
      case 'down-left':
        offsetX = -40;
        break;
      case 'down-right':
        offsetX = 40;
        break;
    }
    
    this.scene.tweens.add({
      targets: this.graphics,
      x: startX + offsetX,
      y: startY + offsetY,
      alpha: 0,
      duration: 800,
      ease: 'Quad.easeIn',
      onUpdate: () => {
        // Keep the shield aura with the falling sprite (it is consumed when
        // the fall resolves into a life loss).
        this.moveSpriteTo(this.graphics.x, this.graphics.y);
      },
      onComplete: () => {
        this.isHopping = false;
        onComplete?.();
      }
    });
  }

  /**
   * Respawn at a specific grid position (restores visibility, depth and
   * shield position). Used by GameScene after a life is lost: the top cube
   * after a fall, the death cube after an enemy hit.
   */
  respawnAt(row: number, col: number) {
    this.row = row;
    this.col = col;
    this.graphics.setAlpha(1);
    this.updatePosition();
  }

  /**
   * Reset player to the top cube
   */
  reset() {
    this.respawnAt(0, 0);
  }

  /**
   * Destroy the player graphics
   */
  destroy() {
    this.shieldTween?.stop();
    this.graphics.destroy();
  }
}
