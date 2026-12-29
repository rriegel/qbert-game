import Phaser from 'phaser';
import { Enemy } from '../entities/enemies/Enemy';
import { RedBall } from '../entities/enemies/RedBall';
import { Coily } from '../entities/enemies/Coily';
import { Slick } from '../entities/enemies/Slick';
import { Pyramid } from '../entities/Pyramid';
import {
  CollisionGate,
  pickEnemySpawn,
  spawnIntervalForLevel
} from '../rules/enemyRules';

export type CollisionOutcome = 'death' | 'absorbed';

export class EnemyManager {
  private scene: Phaser.Scene;
  private pyramid: Pyramid;
  private enemies: Enemy[] = [];
  private spawnTimer: Phaser.Time.TimerEvent;
  private spawnInterval: number = 5000;
  private currentLevel: number = 1;
  private onPlayerCollision: ((enemy: Enemy) => CollisionOutcome) | null = null;
  private collisionGate: CollisionGate = new CollisionGate();
  private isPaused: boolean = false;

  constructor(scene: Phaser.Scene, pyramid: Pyramid) {
    this.scene = scene;
    this.pyramid = pyramid;
    
    // Start spawning enemies
    this.spawnTimer = scene.time.addEvent({
      delay: this.spawnInterval,
      loop: true,
      callback: () => this.spawnEnemy()
    });
  }

  /**
   * Set callback for when the player collides with an enemy. The callback
   * returns what the hit does: `'death'` costs a life (scene handles it);
   * `'absorbed'` means a shield took the hit — the colliding enemy is
   * destroyed and the player carries on.
   */
  setOnPlayerCollision(callback: (enemy: Enemy) => CollisionOutcome): void {
    this.onPlayerCollision = callback;
  }

  /**
   * Reset collision cooldown (called when player becomes invulnerable)
   */
  resetCollisionCooldown(): void {
    this.collisionGate.reset(this.scene.time.now);
  }

  /**
   * Pause enemy movement (during level transition)
   */
  pause(): void {
    this.isPaused = true;
  }

  /**
   * Resume enemy movement
   */
  resume(): void {
    this.isPaused = false;
  }

  /**
   * Re-sync the pyramid reference after a level transition.
   * LevelSystem.advanceLevel() destroys the old pyramid; enemies (e.g. Slick
   * reverting cube colors) would otherwise touch the destroyed instance.
   */
  setPyramid(pyramid: Pyramid): void {
    this.pyramid = pyramid;
  }

  /**
   * Update level to adjust spawn rates
   */
  setLevel(level: number): void {
    this.currentLevel = level;
    // Spawn faster at higher levels
    this.spawnInterval = spawnIntervalForLevel(level);
    this.spawnTimer.reset({
      delay: this.spawnInterval,
      loop: true,
      callback: () => this.spawnEnemy()
    });
  }

  /**
   * Update all enemies without checking collisions (during invulnerability)
   */
  updateWithoutCollision(): void {
    for (const enemy of this.enemies) {
      if (enemy.isAlive) {
        enemy.update();
      }
    }
    this.enemies = this.enemies.filter(e => e.isAlive);
  }

  /**
   * Spawn a random enemy
   */
  private spawnEnemy(): void {
    const rand = Math.random();
    const sideRand = Math.random();
    const spawn = pickEnemySpawn(this.currentLevel, rand, sideRand);

    if (spawn.kind === 'slick') {
      // Spawn Slick from bottom (randomly left or right)
      const slick = new Slick(this.scene, spawn.row, spawn.col);
      slick.setOnRevertCube((row, col) => {
        this.pyramid.resetCubeColor(row, col);
      });
      this.enemies.push(slick);
    } else if (spawn.kind === 'coily') {
      // Spawn Coily from top (row 0, col 0) - egg bounces down
      const coily = new Coily(this.scene, spawn.row, spawn.col);
      this.enemies.push(coily);
    } else {
      // Spawn Red Ball from top
      const redBall = new RedBall(this.scene, spawn.row, spawn.col);
      this.enemies.push(redBall);
    }
  }

  /**
   * Update all enemies and check collisions
   */
  update(playerRow: number, playerCol: number, isInvulnerable: boolean = false): void {
    let collisionDetected = false;
    this.collisionGate.tick();
    
    // Skip all updates if paused
    if (this.isPaused) {
      return;
    }
    
    // Skip collision detection if player is invulnerable
    if (isInvulnerable) {
      // Still update enemies
      for (const enemy of this.enemies) {
        if (enemy.isAlive) {
          enemy.update();
          if (enemy instanceof Coily) {
            enemy.setPlayerPosition(playerRow, playerCol);
          }
        }
      }
      this.enemies = this.enemies.filter(e => e.isAlive);
      return;
    }
    
    // Update enemies
    for (const enemy of this.enemies) {
      if (enemy.isAlive) {
        enemy.update();
        
        // Update Coily with player position
        if (enemy instanceof Coily) {
          enemy.setPlayerPosition(playerRow, playerCol);
        }
        
        // Check collision with player (only if no collision this frame and enough frames have passed)
        if (!collisionDetected && enemy.isAtPosition(playerRow, playerCol)) {
          const now = this.scene.time.now;
          const timeSinceLastCollision = now - this.collisionGate.lastCollisionTime;
          console.log(`Collision detected! Time since last: ${timeSinceLastCollision}ms, Frames since: ${this.collisionGate.framesSinceCollision}, Cooldown: ${this.collisionGate.cooldownMs}ms, Min frames: ${this.collisionGate.minFrames}`);
          
          if (this.collisionGate.canAccept(now)) {
            console.log('✓ Collision accepted - triggering player death');
            this.collisionGate.accept(now);
            collisionDetected = true;
            const outcome = this.onPlayerCollision ? this.onPlayerCollision(enemy) : 'death';
            if (outcome === 'absorbed') {
              // Shield took the hit: the enemy is knocked out of play.
              enemy.destroy();
            }
          } else {
            console.log(`✗ Collision rejected - time check: ${timeSinceLastCollision > this.collisionGate.cooldownMs}, frame check: ${this.collisionGate.framesSinceCollision >= this.collisionGate.minFrames}`);
          }
        }
      }
    }
    
    // Remove dead enemies
    this.enemies = this.enemies.filter(e => e.isAlive);
  }

  /**
   * Clear all enemies without destroying the spawn timer
   */
  clearAllEnemies(): void {
    for (const enemy of this.enemies) {
      enemy.destroy();
    }
    this.enemies = [];
  }

  /**
   * Destroy all enemies
   */
  destroy(): void {
    if (this.spawnTimer) {
      this.spawnTimer.destroy();
    }
    this.clearAllEnemies();
  }

  /**
   * Make all Coily enemies fall off the pyramid (when player uses disk)
   * Returns the number of Coily enemies defeated
   */
  makeCoilyFallOff(): number {
    let defeatedCount = 0;
    
    for (const enemy of this.enemies) {
      if (enemy instanceof Coily && enemy.isAlive) {
        // Animate Coily falling off
        enemy.hopOff(enemy.row + 1, enemy.col, () => {
          enemy.destroy();
        });
        defeatedCount++;
      }
    }
    
    return defeatedCount;
  }

  /**
   * Slow down all enemies for a duration
   */
  slowEnemies(duration: number): void {
    for (const enemy of this.enemies) {
      if (enemy.isAlive) {
        enemy.setSpeedMultiplier(0.5);
        
        // Restore normal speed after duration
        this.scene.time.delayedCall(duration, () => {
          if (enemy.isAlive) {
            enemy.setSpeedMultiplier(1.0);
          }
        });
      }
    }
  }
}
