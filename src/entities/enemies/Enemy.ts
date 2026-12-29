import Phaser from 'phaser';
import { gridToScreen } from '../../utils/Isometric';
import { enemyHopDuration } from '../../rules/enemyRules';
import { enemyDepth } from '../../rules/depth';

export type EnemyDirection = 'down-left' | 'down-right';

export abstract class Enemy {
  public row: number;
  public col: number;
  public graphics: Phaser.GameObjects.Graphics;
  public screenX: number;
  public screenY: number;
  public isAlive: boolean = true;
  public previousRow: number = 0;
  public previousCol: number = 0;
  
  protected scene: Phaser.Scene;
  protected baseHopDuration: number = 400;
  protected hopDuration: number = 400;
  protected isHopping: boolean = false;
  /**
   * True while the spawn entry tween (descent from off-screen) is still
   * playing. The logical row/col is the spawn cube from construction, but
   * the sprite is not on that cube yet — collision starts when it lands.
   */
  protected isEntering: boolean = false;
  protected speedMultiplier: number = 1.0;

  constructor(scene: Phaser.Scene, row: number, col: number) {
    this.scene = scene;
    this.row = row;
    this.col = col;
    this.previousRow = row;
    this.previousCol = col;
    
    const screenPos = gridToScreen(row, col);
    this.screenX = screenPos.x;
    this.screenY = screenPos.y;
    
    this.graphics = scene.add.graphics();
    this.graphics.setPosition(this.screenX, this.screenY);
    this.graphics.setDepth(enemyDepth(row));
    this.render();
  }

  /**
   * Render the enemy - must be implemented by subclasses
   */
  protected abstract render(): void;

  /**
   * Update enemy position and state
   */
  update(): void {
    // Override in subclasses
  }

  /**
   * Hop to a new position with animation
   */
  protected hop(targetRow: number, targetCol: number, onComplete?: () => void): void {
    if (this.isHopping) return;
    
    this.isHopping = true;
    this.previousRow = this.row;
    this.previousCol = this.col;
    this.row = targetRow;
    this.col = targetCol;
    
    const startPos = { x: this.screenX, y: this.screenY };
    const targetPos = gridToScreen(targetRow, targetCol);
    
    // Depth follows the target row for the whole hop (front rows draw last)
    this.graphics.setDepth(enemyDepth(targetRow));
    
    // Animate hop with arc - interpolate from start to target
    this.scene.tweens.add({
      targets: this.graphics,
      x: targetPos.x,
      y: targetPos.y,
      duration: this.hopDuration,
      ease: 'Sine.easeOut',
      onUpdate: (tween) => {
        const progress = tween.progress;
        // Interpolate position from start to target
        const currentX = startPos.x + (targetPos.x - startPos.x) * progress;
        const currentY = startPos.y + (targetPos.y - startPos.y) * progress;
        // Add arc (jump up and down)
        const arcHeight = -30;
        const arc = arcHeight * Math.sin(progress * Math.PI);
        this.graphics.x = currentX;
        this.graphics.y = currentY + arc;
      },
      onComplete: () => {
        this.screenX = targetPos.x;
        this.screenY = targetPos.y;
        this.graphics.setPosition(this.screenX, this.screenY);
        this.isHopping = false;
        if (onComplete) onComplete();
      }
    });
  }

  /**
   * Check if enemy is at the same position as another entity
   * Only returns true once the entry tween has landed the sprite on the cube
   * and no hop animation is in flight.
   */
  isAtPosition(row: number, col: number): boolean {
    // Not collidable while entering the board or mid-hop
    if (this.isHopping || this.isEntering) {
      return false;
    }
    return this.row === row && this.col === col;
  }

  /**
   * Animate enemy entering from above the screen
   */
  enterFromTop(onComplete: () => void): void {
    const targetX = this.screenX;
    const targetY = this.screenY;
    this.graphics.setPosition(targetX, targetY - 200);
    this.isEntering = true;
    this.scene.tweens.add({
      targets: this.graphics,
      x: targetX,
      y: targetY,
      duration: 500,
      ease: 'Bounce.easeOut',
      onComplete: () => {
        this.isEntering = false;
        onComplete();
      }
    });
  }

  /**
   * Animate enemy entering from below the screen
   */
  enterFromBottom(onComplete: () => void): void {
    const targetX = this.screenX;
    const targetY = this.screenY;
    this.graphics.setPosition(targetX, targetY + 200);
    this.isEntering = true;
    this.scene.tweens.add({
      targets: this.graphics,
      x: targetX,
      y: targetY,
      duration: 500,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.isEntering = false;
        onComplete();
      }
    });
  }

  /**
   * Animate enemy hopping off the pyramid
   */
  hopOff(targetRow: number, targetCol: number, onComplete: () => void): void {
    this.graphics.setDepth(enemyDepth(targetRow));
    const targetPos = gridToScreen(targetRow, targetCol);
    const startX = this.screenX;
    const startY = this.screenY;
    
    this.scene.tweens.add({
      targets: this.graphics,
      x: targetPos.x,
      y: targetPos.y,
      duration: this.hopDuration,
      ease: 'Sine.easeOut',
      onUpdate: (tween) => {
        const progress = tween.progress;
        const arcHeight = -30;
        const arc = arcHeight * Math.sin(progress * Math.PI);
        const currentX = startX + (targetPos.x - startX) * progress;
        const currentY = startY + (targetPos.y - startY) * progress;
        this.graphics.x = currentX;
        this.graphics.y = currentY + arc;
      },
      onComplete: () => onComplete()
    });
  }

  /**
   * Set speed multiplier (1.0 = normal, 0.5 = half speed, etc.)
   */
  setSpeedMultiplier(multiplier: number): void {
    this.speedMultiplier = multiplier;
    this.hopDuration = enemyHopDuration(this.baseHopDuration, multiplier);
  }

  /**
   * Destroy the enemy
   */
  destroy(): void {
    this.isAlive = false;
    this.graphics.destroy();
  }
}
