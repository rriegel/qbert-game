import { createFakeScene, type FakeScene, type FakeGraphics } from './fakeScene';
import { GameScene } from '../../src/scenes/GameScene';
import type { Player } from '../../src/entities/Player';
import type { Pyramid } from '../../src/entities/Pyramid';
import { expect } from 'vitest';

/**
 * Integration harness for GameScene in Vitest's node environment.
 *
 * GameScene extends Phaser.Scene, so test files must `vi.mock('phaser', ...)`
 * with a Scene class + Geom.Point + Display.Color + Input.Keyboard.KeyCodes.
 * The fake scene handles are copied onto the GameScene instance, and the
 * player's arrow keys are driven through the InputSystem's cursor keys.
 *
 * The scene's fields are private; tests drive the public lifecycle
 * (create/update/flushDelayed) and inspect the resulting state through the
 * `internals` view (which is exactly the state a player would observe).
 */

export type KeyName = 'up' | 'down' | 'left' | 'right';
export type Keys = Record<KeyName, { isDown: boolean }>;

export interface GameInternals {
  player: Player;
  lives: number;
  levelSystem: { pyramid: Pyramid };
}

export interface GameHarness {
  scene: FakeScene;
  game: GameScene;
  internals: GameInternals;
  /** Hold one direction key for a single update (the fake hop completes sync). */
  hop(key: KeyName): void;
}

export function createGameSceneHarness(): GameHarness {
  const scene = createFakeScene();
  const keys: Keys = {
    up: { isDown: false },
    down: { isDown: false },
    left: { isDown: false },
    right: { isDown: false }
  };
  const keyboard = scene.input.keyboard as unknown as {
    createCursorKeys: () => Record<string, unknown>;
    addKeys: () => Record<string, unknown>;
  };
  keyboard.createCursorKeys = () => keys as unknown as Record<string, unknown>;
  keyboard.addKeys = () => ({});

  const game = new GameScene();
  Object.assign(game, scene);
  game.create();

  const internals = game as unknown as GameInternals;
  const hop = (key: KeyName): void => {
    keys[key].isDown = true;
    game.update();
    keys[key].isDown = false;
  };

  return { scene, game, internals, hop };
}

/** Spawn an enemy through the manager's spawn timer; returns its graphics. */
export function spawnEnemy(scene: FakeScene): FakeGraphics {
  const before = scene.graphics.length;
  // scene.time.events[0] is EnemyManager's spawn timer (level 1 → RedBall at
  // the top corner; its entry tween completes synchronously).
  scene.time.events[0].callback();
  const enemyGraphics = scene.graphics[before];
  expect(scene.graphics.length).toBe(before + 1);
  return enemyGraphics;
}

/** Add the most recent graphics object created on the scene (after an action). */
export function lastGraphics(scene: FakeScene): FakeGraphics {
  return scene.graphics[scene.graphics.length - 1];
}
