import { describe, it, expect, vi, afterEach } from 'vitest';
import { createGameSceneHarness, lastGraphics, spawnEnemy } from './helpers/gameSceneHarness';
import { uiDepth } from '../src/rules/depth';
import { PYRAMID_ROWS } from '../src/config/constants';

vi.mock('phaser', () => ({
  default: {
    Scene: class Scene {
      constructor(config?: { key?: string }) {
        (this as { key?: string }).key = config?.key;
      }
    },
    Geom: {
      Point: class Point {
        constructor(public x: number, public y: number) {}
      }
    },
    Display: {
      Color: {
        HSVToRGB: () => ({ color: 0xffffff })
      }
    },
    Input: {
      Keyboard: {
        KeyCodes: { W: 87, A: 65, S: 83, D: 68 }
      }
    }
  }
}));

describe('GameScene shield (fake scene)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('absorbs one enemy hit: no life lost, enemy knocked out, aura gone', () => {
    const { scene, game, internals } = createGameSceneHarness();
    vi.spyOn(Math, 'random').mockReturnValue(0.9);

    internals.player.activateShield();
    const aura = lastGraphics(scene);
    expect(internals.player.hasShield).toBe(true);
    expect(aura.destroyed).toBe(false);

    // RedBall spawns on the top corner — the cube the player is standing on.
    const enemyGraphics = spawnEnemy(scene);

    scene.time.now = 6001; // past the initial 5s collision grace window
    game.update();

    // Shield took the hit: no life lost, shield spent, enemy removed.
    expect(internals.lives).toBe(3);
    expect(internals.player.hasShield).toBe(false);
    expect(aura.destroyed).toBe(true);
    expect(enemyGraphics.destroyed).toBe(true);
    expect(internals.player.row).toBe(0);
    expect(internals.player.col).toBe(0);

    // The player gets a UI callout above the board.
    const callout = scene.texts.find((t) => t.text === 'Shield Absorbed!');
    expect(callout).toBeDefined();
    expect(callout?.depth).toBe(uiDepth());
  });

  it('costs a life when a second hit lands after the shield is spent', () => {
    const { scene, game, internals } = createGameSceneHarness();
    vi.spyOn(Math, 'random').mockReturnValue(0.9);

    internals.player.activateShield();
    spawnEnemy(scene);
    scene.time.now = 6001;
    game.update(); // absorbed
    expect(internals.lives).toBe(3);
    expect(internals.player.hasShield).toBe(false);

    // Another enemy lands on the player once the collision gate reopens
    // (5s cooldown + 120 frames) — no shield left, so this one costs a life.
    const secondEnemy = spawnEnemy(scene);
    scene.time.now = 12000;
    for (let i = 0; i < 130; i++) {
      game.update();
    }

    expect(internals.lives).toBe(2);
    expect(secondEnemy.destroyed).toBe(true); // life loss still clears the board
  });

  it('clears the shield when a life is lost by falling off the pyramid', () => {
    const { scene, internals, hop } = createGameSceneHarness();

    internals.player.activateShield();
    const aura = lastGraphics(scene);

    hop('left'); // up-left off the top-left edge → fall
    expect(internals.lives).toBe(2);
    expect(internals.player.hasShield).toBe(false);
    expect(aura.destroyed).toBe(true);

    scene.flushDelayed();
    expect(internals.player.hasShield).toBe(false);
    expect(internals.player.row).toBe(0);
    expect(internals.player.col).toBe(0);
  });

  it('clears the shield when advancing to the next level', () => {
    const { scene, internals, hop } = createGameSceneHarness();

    internals.player.activateShield();
    const aura = lastGraphics(scene);

    // Color every cube except the one the player is about to land on.
    const pyramid = internals.levelSystem.pyramid;
    for (let row = 0; row < PYRAMID_ROWS; row++) {
      for (let col = 0; col <= row; col++) {
        if (row === 1 && col === 0) continue;
        pyramid.colorCube(row, col);
      }
    }
    expect(pyramid.isCubeColored(1, 0)).toBe(false);

    hop('down'); // lands on (1, 0): the last cube → level complete
    expect(pyramid.isComplete()).toBe(true);

    scene.flushDelayed(); // level-transition delayedCall
    expect(internals.player.hasShield).toBe(false);
    expect(aura.destroyed).toBe(true);
  });
});
