import { describe, it, expect, vi, afterEach } from 'vitest';
import { createGameSceneHarness, spawnEnemy } from './helpers/gameSceneHarness';
import { gridToScreen } from '../src/utils/Isometric';

// GameScene extends Phaser.Scene and pulls in the whole entity graph. The
// fake-scene handles are copied onto the instance, and Phaser is stubbed just
// enough for the constructors/renderers that run in node.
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

describe('GameScene life loss (fake scene)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('respawns on the top cube and clears enemies after falling off the pyramid', () => {
    const { scene, internals, hop } = createGameSceneHarness();

    // Walk down the left edge to (4, 0), coloring each cube on the way.
    for (let i = 0; i < 4; i++) hop('down');
    expect(internals.player.row).toBe(4);
    expect(internals.player.col).toBe(0);
    expect(internals.levelSystem.pyramid.isCubeColored(4, 0)).toBe(true);

    // An enemy appears on the board (RedBall at the top corner).
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
    const enemyGraphics = spawnEnemy(scene);
    expect(enemyGraphics.destroyed).toBe(false);

    // Hop up-left off the left edge (no disc on row 4) → fall → life lost.
    hop('left');

    expect(internals.lives).toBe(2);
    expect(enemyGraphics.destroyed).toBe(true); // enemies leave the board
    expect(internals.levelSystem.pyramid.isCubeColored(4, 0)).toBe(true); // colors kept

    // Respawn is deferred by the death delay; it lands on the topmost cube.
    scene.flushDelayed();
    expect(internals.player.row).toBe(0);
    expect(internals.player.col).toBe(0);
    expect(internals.levelSystem.pyramid.isCubeColored(4, 0)).toBe(true);
  });

  it('respawns on the death cube and clears enemies after an enemy hit', () => {
    const { scene, game, internals, hop } = createGameSceneHarness();

    // Hop down-right to (1, 1) — not the top cube — coloring it.
    hop('right');
    expect(internals.player.row).toBe(1);
    expect(internals.player.col).toBe(1);
    expect(internals.levelSystem.pyramid.isCubeColored(1, 1)).toBe(true);

    // RedBall spawns at (0, 0) and hops down-right onto the player's cube.
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
    const enemyGraphics = spawnEnemy(scene);
    scene.time.events[1].callback(); // RedBall.move → (1, 1)
    expect(enemyGraphics.destroyed).toBe(false);

    // Past the 5s initial collision grace window.
    scene.time.now = 6001;
    game.update();

    expect(internals.lives).toBe(2);
    expect(enemyGraphics.destroyed).toBe(true); // the enemy hit clears the board
    expect(internals.levelSystem.pyramid.isCubeColored(1, 1)).toBe(true);

    // Still at the death cube during the delay; input is locked.
    hop('down');
    expect(internals.player.row).toBe(1);
    expect(internals.player.col).toBe(1);

    scene.flushDelayed();
    const pos = gridToScreen(1, 1);
    expect(internals.player.row).toBe(1);
    expect(internals.player.col).toBe(1);
    expect(internals.player.graphics.x).toBe(pos.x);
    expect(internals.player.graphics.y).toBe(pos.y);
    expect(internals.levelSystem.pyramid.isCubeColored(1, 1)).toBe(true);
  });

  it('does not collide with an enemy while it is still entering the board', () => {
    const { scene, game, internals } = createGameSceneHarness();
    vi.spyOn(Math, 'random').mockReturnValue(0.9);

    // Hold the RedBall's entry tween open so it stays airborne above (0, 0),
    // where the player is standing.
    let entryTween: Record<string, unknown> | undefined;
    const tweens = scene.tweens as unknown as {
      add: (config: Record<string, unknown>) => { stop: () => void; destroy: () => void };
    };
    const realAdd = tweens.add;
    tweens.add = (config) => {
      entryTween = config;
      return { stop() {}, destroy() {} };
    };
    const enemyGraphics = spawnEnemy(scene);
    tweens.add = realAdd;
    expect(entryTween).toBeDefined();

    scene.time.now = 6001;
    game.update();
    expect(internals.lives).toBe(3); // still descending — not collidable
    expect(enemyGraphics.destroyed).toBe(false);

    // The enemy lands on the player's cube and is dangerous from then on.
    (entryTween?.onComplete as () => void)();
    game.update();
    expect(internals.lives).toBe(2);
    expect(enemyGraphics.destroyed).toBe(true); // life loss clears the board
  });

  it('only takes one life for a single death event', () => {
    const { scene, game, internals, hop } = createGameSceneHarness();

    hop('right'); // (1, 1)
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
    spawnEnemy(scene);
    scene.time.events[1].callback(); // RedBall → (1, 1)

    scene.time.now = 6001;
    game.update();
    expect(internals.lives).toBe(2);

    // Further frames during the respawn window must not cost another life.
    scene.time.now = 12000;
    game.update();
    game.update();
    expect(internals.lives).toBe(2);
  });
});
