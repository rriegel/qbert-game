import {
  SCORE_CUBE_COLOR,
  SCORE_ENEMY_DEFEAT,
  SCORE_LEVEL_BONUS
} from '../config/constants';

/**
 * Pure scoring rules. Phaser-free — see src/rules/README.md.
 * Reproduces current behavior exactly, including combo counting past the cap.
 */

export interface ScoreState {
  score: number;
  combo: number;
}

export const COMBO_CAP = 4;

export function initialScoreState(): ScoreState {
  return { score: 0, combo: 0 };
}

export interface CubeScoreResult {
  state: ScoreState;
  points: number;
  multiplier: number;
}

/**
 * Award points for coloring a cube. The combo counter itself is uncapped
 * (the UI shows "Combo: 5x (×4)"); only the points multiplier caps.
 */
export function applyCubeScore(state: ScoreState): CubeScoreResult {
  const combo = state.combo + 1;
  const multiplier = Math.min(combo, COMBO_CAP);
  const points = SCORE_CUBE_COLOR * multiplier;

  return {
    state: { score: state.score + points, combo },
    points,
    multiplier
  };
}

export function levelBonus(level: number): number {
  return SCORE_LEVEL_BONUS * level;
}

export function enemyDefeatScore(count: number = 1): number {
  return SCORE_ENEMY_DEFEAT * count;
}

export function resetCombo(state: ScoreState): ScoreState {
  return { ...state, combo: 0 };
}
