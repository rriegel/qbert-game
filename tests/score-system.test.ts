import { describe, it, expect } from 'vitest';
import { ScoreSystem } from '../src/systems/ScoreSystem';
import { createFakeScene } from './helpers/fakeScene';

describe('ScoreSystem wiring (fake scene)', () => {
  it('renders the score and combo labels through the scene text objects', () => {
    const scene = createFakeScene();
    const scores = new ScoreSystem(scene);

    const scoreText = scene.texts[0];
    const comboText = scene.texts[1];

    expect(scoreText.text).toBe('Score: 0');
    expect(comboText.text).toBe('');

    scores.addCubeScore();
    scores.addCubeScore();

    // 25 for the first cube + 50 for the second (2x multiplier).
    expect(scores.getScore()).toBe(75);
    expect(scores.getCombo()).toBe(2);
    expect(scoreText.text).toBe('Score: 75');
    expect(comboText.text).toBe('Combo: 2x (×2)');

    scores.addLevelBonus(2);
    expect(scores.getScore()).toBe(575);
    expect(scoreText.text).toBe('Score: 575');

    scores.addEnemyDefeatScore(2);
    expect(scores.getScore()).toBe(1575);
    expect(scoreText.text).toBe('Score: 1575');

    scores.resetCombo();
    expect(scores.getCombo()).toBe(0);
    expect(comboText.text).toBe('');

    scores.reset();
    expect(scores.getScore()).toBe(0);
    expect(scoreText.text).toBe('Score: 0');
  });

  it('records every text update in order on the score label', () => {
    const scene = createFakeScene();
    const scores = new ScoreSystem(scene);
    const scoreText = scene.texts[0];

    scores.addCubeScore();
    scores.reset();

    expect(scoreText.history).toEqual(['Score: 0', 'Score: 25', 'Score: 0']);
  });

  it('spawns floating callout texts without touching the score labels', () => {
    const scene = createFakeScene();
    const scores = new ScoreSystem(scene);

    expect(scene.texts).toHaveLength(2);

    scores.addCubeScore();
    const floating = scene.texts[2];
    expect(floating.text).toBe('+25');
    expect(scene.texts).toHaveLength(3);

    scores.addLevelBonus(1);
    expect(scene.texts[3].text).toBe('Level Bonus: +250');

    scores.addEnemyDefeatScore(1);
    expect(scene.texts[4].text).toBe('Coily Defeated: +500');
  });
});
