import { describe, it, expect, vi, afterEach } from 'vitest';
import { createFakeScene, type FakeScene } from './helpers/fakeScene';
import { GameScene } from '../src/scenes/GameScene';
import type { Player } from '../src/entities/Player';
import type { Pyramid } from '../src/entities/Pyramid';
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

type KeyName = 'up' | 'down' | 'left' | 'right';
type Keys = Record<KeyName, { isDown: boolean }>;

/**
 * The scene's fields are private; this integration test drives the public
 * lifecycle (create/update/flushDelayed) and inspects the resulting state.
 */
interface GameInternals {
  player: Player;
  lives: number;
  levelSystem: { pyramid: Pyramid };
}

interface Harness {
  scene: FakeScene;
  game: GameScene;
  internals: GameInternals;
  /** Hold one direction key for a single update (the fake hop completes sync). */
  hop(key: KeyName): void;
}

function setup(): Harness {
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
function spawnEnemy(scene: FakeScene): ReturnType<typeof scene.add.graphics> {
  const before = scene.graphics.length;
  // scene.time.events[0] is EnemyManager's spawn timer (level 1 → RedBall at
  // the top corner; its entry tween completes synchronously).
  scene.time.events[0].callback();
  const enemyGraphics = scene.graphics[before];
  expect(scene.graphics.length).toBe(before + 1);
  return enemyGraphics;
}

describe('GameScene life loss (fake scene)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('respawns on the top cube and clears enemies after falling off the pyramid', () => {
    const { scene, internals, hop } = setup();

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
    const { scene, game, internals, hop } = setup();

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

  it('only takes one life for a single death event', () => {
    const { scene, game, internals, hop } = setup();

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
