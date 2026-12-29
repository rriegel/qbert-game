import Phaser from 'phaser';
import {
  COMBO_CAP,
  ScoreState,
  applyCubeScore,
  enemyDefeatScore,
  initialScoreState,
  levelBonus,
  resetCombo
} from '../rules/scoring';
import { uiDepth } from '../rules/depth';

export class ScoreSystem {
  private state: ScoreState = initialScoreState();
  private scoreText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.createUI();
  }

  private createUI(): void {
    this.scoreText = this.scene.add.text(10, 10, 'Score: 0', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'monospace'
    });
    this.scoreText.setScrollFactor(0);
    this.scoreText.setDepth(uiDepth());

    this.comboText = this.scene.add.text(10, 40, '', {
      fontSize: '16px',
      color: '#ffff00',
      fontFamily: 'monospace'
    });
    this.comboText.setScrollFactor(0);
    this.comboText.setDepth(uiDepth());
  }

  public addCubeScore(): void {
    const result = applyCubeScore(this.state);
    this.state = result.state;
    this.updateUI();

    // Show floating score text
    this.showFloatingScore(result.points, result.multiplier);
  }

  public addLevelBonus(level: number): void {
    const bonus = levelBonus(level);
    this.state = { ...this.state, score: this.state.score + bonus };
    this.updateUI();

    // Show floating bonus text
    const text = this.scene.add.text(400, 300, `Level Bonus: +${bonus}`, {
      fontSize: '24px',
      color: '#00ff00',
      fontFamily: 'monospace'
    });
    text.setOrigin(0.5);
    text.setScrollFactor(0);
    text.setDepth(uiDepth());

    this.scene.tweens.add({
      targets: text,
      y: 250,
      alpha: 0,
      duration: 1500,
      ease: 'Power2'
    });
  }

  public addEnemyDefeatScore(count: number = 1): void {
    const points = enemyDefeatScore(count);
    this.state = { ...this.state, score: this.state.score + points };
    this.updateUI();

    // Show floating score text
    const text = this.scene.add.text(400, 300, `Coily Defeated: +${points}`, {
      fontSize: '24px',
      color: '#ff00ff',
      fontFamily: 'monospace'
    });
    text.setOrigin(0.5);
    text.setScrollFactor(0);
    text.setDepth(uiDepth());

    this.scene.tweens.add({
      targets: text,
      y: 250,
      alpha: 0,
      duration: 1500,
      ease: 'Power2'
    });
  }

  public resetCombo(): void {
    this.state = resetCombo(this.state);
    this.updateUI();
  }

  public getScore(): number {
    return this.state.score;
  }

  public getCombo(): number {
    return this.state.combo;
  }

  public reset(): void {
    this.state = initialScoreState();
    this.updateUI();
  }

  private updateUI(): void {
    this.scoreText.setText(`Score: ${this.state.score}`);

    if (this.state.combo > 1) {
      const multiplier = Math.min(this.state.combo, COMBO_CAP);
      this.comboText.setText(`Combo: ${this.state.combo}x (×${multiplier})`);
    } else {
      this.comboText.setText('');
    }
  }

  private showFloatingScore(points: number, multiplier: number): void {
    const text = this.scene.add.text(400, 100, `+${points}`, {
      fontSize: '18px',
      color: multiplier >= 3 ? '#ff00ff' : multiplier >= 2 ? '#ffff00' : '#ffffff',
      fontFamily: 'monospace'
    });
    text.setOrigin(0.5);
    text.setScrollFactor(0);
    text.setDepth(uiDepth());

    this.scene.tweens.add({
      targets: text,
      y: 50,
      alpha: 0,
      duration: 1000,
      ease: 'Power2'
    });
  }
}
