import { describe, it, expect, vi, afterEach } from 'vitest';
import { createGameSceneHarness, spawnEnemy } from './helpers/gameSceneHarness';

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

describe('GameScene disc ride arrival (fake scene)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('grants brief invulnerability on arrival so a spawning enemy cannot take a life', () => {
    const { scene, game, internals, hop } = createGameSceneHarness();
    vi.spyOn(Math, 'random').mockReturnValue(0.9);

    // Travel to the left-edge cube (3, 0), where the left disc is boarded.
    for (let i = 0; i < 3; i++) hop('down');
    expect(internals.player.row).toBe(3);
    expect(internals.player.col).toBe(0);

    // An enemy spawns on the top cube just before the ride lands there.
    const enemyGraphics = spawnEnemy(scene);
    expect(enemyGraphics.destroyed).toBe(false);

    // Hop up-left off the left edge → land on the disc → ride to (0, 0).
    hop('left');
    expect(internals.player.row).toBe(0);
    expect(internals.player.col).toBe(0);
    expect(internals.levelSystem.pyramid.isCubeColored(0, 0)).toBe(true);
    expect(internals.lives).toBe(3);

    // Next frame: the spawning enemy is on the player's cube, but the arrival
    // grace absorbs the collision — no life lost, enemy stays on the board.
    scene.time.now = 6001;
    game.update();
    expect(internals.lives).toBe(3);
    expect(enemyGraphics.destroyed).toBe(false);

    // Once the 1.5s grace window ends the enemy is dangerous again.
    scene.flushDelayed();
    game.update();
    expect(internals.lives).toBe(2);
  });
});
