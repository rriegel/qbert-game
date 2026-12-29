import { describe, it, expect, vi, afterEach } from 'vitest';
import { createFakeScene, type FakeScene } from './helpers/fakeScene';
import { EnemyManager } from '../src/systems/EnemyManager';
import { RedBall } from '../src/entities/enemies/RedBall';
import { Slick } from '../src/entities/enemies/Slick';
import type { Pyramid } from '../src/entities/Pyramid';

// Slick's render() uses Phaser.Geom.Point at runtime.
vi.mock('phaser', () => ({
  default: {
    Geom: {
      Point: class Point {
        constructor(public x: number, public y: number) {}
      }
    }
  }
}));

type TweenConfig = Record<string, unknown>;
type Tweens = { add: (config: TweenConfig) => { stop: () => void; destroy: () => void } };

/**
 * Hold the next tween open: the fake's `tweens.add` records the config and
 * returns a no-op handle without running onUpdate/onComplete, so an entry
 * animation can be stepped by hand. Call `release()` to fire its completion
 * and restore the normal synchronous behaviour.
 */
function holdNextTween(scene: FakeScene): {
  taken: () => TweenConfig | undefined;
  release: () => void;
} {
  const tweens = scene.tweens as unknown as Tweens;
  const realAdd = tweens.add;
  let held: TweenConfig | undefined;
  tweens.add = (config) => {
    held = config;
    return { stop() {}, destroy() {} };
  };
  return {
    taken: () => held,
    release: () => {
      const config = held;
      held = undefined;
      tweens.add = realAdd;
      (config?.onComplete as (() => void) | undefined)?.();
    }
  };
}

describe('enemy entry gating (fake scene)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('a RedBall is not collidable while descending onto the top cube', () => {
    const scene = createFakeScene();
    const entry = holdNextTween(scene);

    const ball = new RedBall(scene, 0, 0);
    expect(entry.taken()).toBeDefined();
    expect(ball.isAtPosition(0, 0)).toBe(false);

    entry.release();
    expect(ball.isAtPosition(0, 0)).toBe(true);
  });

  it('a Slick is not collidable while rising onto its bottom-corner cube', () => {
    const scene = createFakeScene();
    const entry = holdNextTween(scene);

    const slick = new Slick(scene, 6, 0);
    expect(entry.taken()).toBeDefined();
    expect(slick.isAtPosition(6, 0)).toBe(false);

    entry.release();
    expect(slick.isAtPosition(6, 0)).toBe(true);
  });

  it('an entering enemy cannot trigger a collision until its entry tween lands', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9);

    const scene = createFakeScene();
    const manager = new EnemyManager(scene, { resetCubeColor: vi.fn() } as unknown as Pyramid);
    const onCollision = vi.fn((): 'death' | 'absorbed' => 'death');
    manager.setOnPlayerCollision(onCollision);
    const entry = holdNextTween(scene);

    // Spawn the RedBall at (0, 0) while the player stands there; entry is held.
    scene.time.events[0].callback();
    expect(entry.taken()).toBeDefined();

    // Past the grace window, but the ball is still descending: no collision.
    scene.time.now = 6001;
    manager.update(0, 0);
    expect(onCollision).not.toHaveBeenCalled();

    // Landing on the cube makes it dangerous.
    entry.release();
    manager.update(0, 0);
    expect(onCollision).toHaveBeenCalledTimes(1);
  });
});
