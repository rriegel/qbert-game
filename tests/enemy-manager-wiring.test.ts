import { describe, it, expect, vi, afterEach } from 'vitest';
import { EnemyManager } from '../src/systems/EnemyManager';
import type { Pyramid } from '../src/entities/Pyramid';
import { createFakeScene } from './helpers/fakeScene';

/** Stub pyramid: only resetCubeColor is used by Slick, which never spawns at level 1. */
function stubPyramid(): Pyramid {
  return { resetCubeColor: vi.fn() } as unknown as Pyramid;
}

/**
 * Build a manager with a RedBall spawned at (0, 0).
 * Level 1 + Math.random() = 0.9 always picks a redball from the top corner.
 */
function setupWithRedBall(outcome: 'death' | 'absorbed' = 'death') {
  const scene = createFakeScene();
  const manager = new EnemyManager(scene, stubPyramid());
  const onCollision = vi.fn((): 'death' | 'absorbed' => outcome);
  manager.setOnPlayerCollision(onCollision);
  // scene.time.events[0] is the spawn timer created by the manager constructor.
  scene.time.events[0].callback();
  return { scene, manager, onCollision };
}

// EnemyManager imports Slick, whose render() calls `new Phaser.Geom.Point(...)`
// — a runtime use of Phaser that pulls the whole engine into node. Level 1 only
// ever spawns RedBalls, so a tiny Geom.Point stub is enough to import the module.
vi.mock('phaser', () => ({
  default: {
    Geom: {
      Point: class Point {
        constructor(public x: number, public y: number) {}
      }
    }
  }
}));

describe('EnemyManager wiring (fake scene)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('spawns a RedBall at (0, 0) and honors the initial 5s grace window', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9);

    const { scene, manager, onCollision } = setupWithRedBall();

    // Spawn timer + RedBall's move timer (enterFromTop completed synchronously).
    expect(scene.time.events).toHaveLength(2);
    expect(scene.graphics).toHaveLength(1);

    // The collision at (0, 0) below proves the spawn landed on the top corner.

    scene.time.now = 4000;
    manager.update(0, 0);
    expect(onCollision).not.toHaveBeenCalled();

    scene.time.now = 6001;
    manager.update(0, 0);
    expect(onCollision).toHaveBeenCalledTimes(1);
  });

  it('does not double-fire while the collision gate is closed', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9);

    const { scene, manager, onCollision } = setupWithRedBall();

    scene.time.now = 6001;
    manager.update(0, 0);
    expect(onCollision).toHaveBeenCalledTimes(1);

    // Frames were reset to 0 by the accepted collision, so an immediate retry is ignored.
    manager.update(0, 0);
    expect(onCollision).toHaveBeenCalledTimes(1);

    // 120 more ticks restore the frame budget, but the 5s cooldown is still closed.
    for (let i = 0; i < 120; i++) {
      manager.update(0, 0);
    }
    expect(onCollision).toHaveBeenCalledTimes(1);

    // Past 6001 + 5000 and with the frames restored, the next collision is accepted.
    scene.time.now = 12000;
    manager.update(0, 0);
    expect(onCollision).toHaveBeenCalledTimes(2);
  });

  it('resetCollisionCooldown restarts the cooldown from the current scene time', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9);

    const { scene, manager, onCollision } = setupWithRedBall();

    scene.time.now = 30000;
    manager.resetCollisionCooldown();

    manager.update(0, 0);
    expect(onCollision).not.toHaveBeenCalled();

    // Cooldown is open at 35001, but the gate still needs 120 frames of ticks
    // (the update above supplied the first one).
    scene.time.now = 35001;
    for (let i = 0; i < 118; i++) {
      manager.update(0, 0);
    }
    expect(onCollision).not.toHaveBeenCalled();

    manager.update(0, 0);
    expect(onCollision).toHaveBeenCalledTimes(1);

    manager.update(0, 0);
    expect(onCollision).toHaveBeenCalledTimes(1);
  });

  it('destroys the colliding enemy when the hit is absorbed (shield)', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9);

    const { scene, manager, onCollision } = setupWithRedBall('absorbed');
    const enemyGraphics = scene.graphics[0];
    expect(enemyGraphics.destroyed).toBe(false);

    scene.time.now = 6001;
    manager.update(0, 0);

    expect(onCollision).toHaveBeenCalledTimes(1);
    expect(enemyGraphics.destroyed).toBe(true);

    // The enemy is gone, so no further collision is reported later on.
    scene.time.now = 12000;
    for (let i = 0; i < 121; i++) {
      manager.update(0, 0);
    }
    expect(onCollision).toHaveBeenCalledTimes(1);
  });
});
