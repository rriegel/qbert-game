import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { InputSystem } from '../systems/InputSystem';
import { LevelSystem } from '../systems/LevelSystem';
import { ScoreSystem } from '../systems/ScoreSystem';
import { EnemyManager } from '../systems/EnemyManager';
import { PowerupManager } from '../systems/PowerupManager';
import { uiDepth } from '../rules/depth';
import { respawnPositionFor } from '../rules/lifeLoss';
import type { DeathCause } from '../rules/lifeLoss';
import { enemyHitOutcome } from '../rules/powerupRules';
import { INVULNERABILITY_DURATION_MS } from '../config/constants';

export class GameScene extends Phaser.Scene {
  private player!: Player;
  private inputSystem!: InputSystem;
  private levelSystem!: LevelSystem;
  private scoreSystem!: ScoreSystem;
  private enemyManager!: EnemyManager;
  private powerupManager!: PowerupManager;
  private isLevelTransitioning: boolean = false;
  private isInvulnerable: boolean = false;
  /** True from the moment a life is lost until the player respawns. */
  private isRespawning: boolean = false;
  /** Guards the invulnerability timer so a newer grace window wins. */
  private invulnerabilityToken: number = 0;
  private levelText!: Phaser.GameObjects.Text;
  private lives: number = 3;
  private livesText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    // Reset game state
    this.lives = 3;
    this.isLevelTransitioning = false;
    this.isInvulnerable = false;
    this.isRespawning = false;
    this.invulnerabilityToken = 0;
    
    // Create systems
    this.levelSystem = new LevelSystem(this);
    this.scoreSystem = new ScoreSystem(this);
    
    // Create player at top of pyramid
    this.player = new Player(this, 0, 0);
    
    // Set up input system
    this.inputSystem = new InputSystem(this);
    
    // Set up enemy manager
    this.enemyManager = new EnemyManager(this, this.levelSystem.pyramid);
    this.enemyManager.setOnPlayerCollision(() => {
      // A shield absorbs one hit; the enemy is knocked out of play.
      if (enemyHitOutcome(this.player.hasShield) === 'absorbed') {
        this.player.consumeShield();
        this.showCallout('Shield Absorbed!', '#00ffff');
        return 'absorbed';
      }
      this.handleLifeLoss('enemy');
      return 'death';
    });
    
    // Set up powerup manager
    this.powerupManager = new PowerupManager(this, this.levelSystem.pyramid);
    this.powerupManager.setEnemyManager(this.enemyManager);
    this.powerupManager.setScoreSystem(this.scoreSystem);
    this.player.powerupManager = this.powerupManager;
    // Classic discs spawn at level start and persist until ridden
    this.powerupManager.spawnLevelDiscs();
    
    // UI
    this.add.text(10, 70, 'Q*bert - Phase 4: Enemies', {
      fontSize: '18px',
      color: '#ffffff'
    }).setDepth(uiDepth());
    
    this.add.text(10, 95, 'Use arrow keys to hop diagonally', {
      fontSize: '14px',
      color: '#aaaaaa'
    }).setDepth(uiDepth());
    
    this.levelText = this.add.text(10, 120, 'Level: 1', {
      fontSize: '14px',
      color: '#aaaaaa'
    }).setDepth(uiDepth());
    
    this.livesText = this.add.text(10, 145, 'Lives: 3', {
      fontSize: '14px',
      color: '#ff6666'
    }).setDepth(uiDepth());
  }

  update() {
    // Skip input during level transition
    if (this.isLevelTransitioning) {
      return;
    }
    
    // Visual indicator for invulnerability (flash player). Alpha is left
    // alone mid-hop (so the fall fade plays) and while awaiting respawn (a
    // fallen player stays hidden).
    if (this.isInvulnerable) {
      this.player.graphics.alpha = Math.sin(this.time.now / 100) > 0 ? 1 : 0.3;
    } else if (!this.player.isHopping && !this.isRespawning) {
      this.player.graphics.alpha = 1;
    }
    
    // Update enemies (skip collision detection while invulnerable or awaiting respawn)
    this.enemyManager.update(
      this.player.row,
      this.player.col,
      this.isInvulnerable || this.isRespawning
    );
    
    // Update powerups
    this.powerupManager.update(this.player);
    
    // Check for extra life milestone
    this.powerupManager.checkExtraLife(this.scoreSystem.getScore(), () => {
      this.lives++;
      this.livesText.setText(`Lives: ${this.lives}`);
    });
    
    // Check for input and initiate hop if not already hopping or awaiting respawn
    if (!this.player.isHopping && !this.isRespawning) {
      const direction = this.inputSystem.getDirection();
      if (direction) {
        this.player.hop(direction, (outcome) => {
          if (outcome === 'fell') {
            // Fell off the pyramid - lose a life
            this.handleLifeLoss('fall');
            return;
          }
          
          if (outcome === 'ride') {
            // The disc sets the player down on the top cube with no warning:
            // grant the respawn grace so a spawning enemy sitting on (0, 0)
            // cannot take a life on arrival.
            this.grantInvulnerability();
          }
          
          // Landed on pyramid - change cube color and add score
          const changed = this.levelSystem.pyramid.changeCubeColor(this.player.row, this.player.col);
          if (changed) {
            this.scoreSystem.addCubeScore();
          }
          
          // Check if level is complete
          if (this.levelSystem.isLevelComplete()) {
            this.handleLevelComplete();
          }
        });
      }
    }
  }
  
  /**
   * Brief invulnerability window: used when the player is placed on a cube
   * without having hopped there himself (respawn after a life loss, or a
   * disc ride landing on the top cube).
   */
  private grantInvulnerability(): void {
    this.isInvulnerable = true;
    const token = ++this.invulnerabilityToken;
    
    this.time.delayedCall(INVULNERABILITY_DURATION_MS, () => {
      // A newer window may have started in the meantime — only clear if it
      // is still the active one.
      if (token === this.invulnerabilityToken) {
        this.isInvulnerable = false;
      }
    });
  }
  
  /**
   * Short fading callout in the UI band (same style as powerup notifications).
   */
  private showCallout(message: string, color: string): void {
    const text = this.add.text(400, 200, message, {
      fontSize: '24px',
      color,
      fontFamily: 'monospace'
    });
    text.setOrigin(0.5);
    text.setScrollFactor(0);
    text.setDepth(uiDepth());
    
    this.tweens.add({
      targets: text,
      y: 150,
      alpha: 0,
      duration: 1500,
      ease: 'Power2',
      onComplete: () => text.destroy()
    });
  }
  
  /**
   * One life is lost — either by falling off the pyramid or by an enemy hit.
   *
   *  - enemy hit → respawn on the exact cube where the player died
   *  - fall      → respawn on the topmost cube (0, 0)
   *  - every active enemy leaves the board when a life is lost
   *  - cube colors are never touched (the pyramid keeps its state)
   *  - input is locked during the respawn delay; the player is briefly
   *    invulnerable after respawning
   */
  private handleLifeLoss(cause: DeathCause): void {
    // One life per death event (a collision can report more than once)
    if (this.isRespawning || this.isInvulnerable) {
      return;
    }
    
    const respawn = respawnPositionFor(cause, this.player.row, this.player.col);
    this.isRespawning = true;
    
    // Losing a life ends the shield (until hit or level end)
    this.player.consumeShield();
    
    // All active enemies disappear from the board
    this.enemyManager.clearAllEnemies();
    
    // Lose a life (prevent going negative)
    this.lives = Math.max(0, this.lives - 1);
    this.livesText.setText(`Lives: ${this.lives}`);
    this.scoreSystem.resetCombo();
    
    if (this.lives <= 0) {
      // Game over
      this.time.delayedCall(500, () => {
        this.scene.start('GameOverScene', { 
          score: this.scoreSystem.getScore(), 
          level: this.levelSystem.currentLevel 
        });
      });
      return;
    }
    
    // Respawn after a short delay, then grant brief invulnerability
    this.time.delayedCall(500, () => {
      this.player.respawnAt(respawn.row, respawn.col);
      this.isRespawning = false;
      this.grantInvulnerability();
    });
  }
  
  private handleLevelComplete() {
    this.isLevelTransitioning = true;
    
    // Pause enemies during level transition
    this.enemyManager.pause();
    
    // Add level bonus
    this.scoreSystem.addLevelBonus(this.levelSystem.currentLevel);
    
    // Show level complete message
    const completeText = this.add.text(400, 300, 'Level Complete!', {
      fontSize: '48px',
      color: '#00ff00',
      fontFamily: 'Arial',
      align: 'center'
    }).setOrigin(0.5);
    completeText.setDepth(uiDepth());
    
    // Advance to next level after delay
    this.time.delayedCall(2000, () => {
      completeText.destroy();
      this.levelSystem.advanceLevel();
      this.player.reset();
      // Shield lasts until hit or level end — a new round clears it
      this.player.consumeShield();
      
      // Clear all enemies and powerups from previous level
      this.enemyManager.clearAllEnemies();
      this.powerupManager.clearAllPowerups();
      // Re-sync managers to the NEW pyramid (advanceLevel rebuilt it);
      // stale references here caused crash-on-collection after transitions.
      this.enemyManager.setPyramid(this.levelSystem.pyramid);
      this.powerupManager.setPyramid(this.levelSystem.pyramid);
      this.enemyManager.setLevel(this.levelSystem.currentLevel);
      this.enemyManager.resume();
      this.isLevelTransitioning = false;
      // Fresh discs for the new level
      this.powerupManager.spawnLevelDiscs();
      
      // Update level display
      this.levelText.setText(`Level: ${this.levelSystem.currentLevel}`);
    });
  }
}
