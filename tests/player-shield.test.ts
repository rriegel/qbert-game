import { describe, it, expect } from 'vitest';
import { createFakeScene } from './helpers/fakeScene';
import { Player } from '../src/entities/Player';
import { shieldDepth } from '../src/rules/depth';
import { gridToScreen } from '../src/utils/Isometric';

describe('Player shield aura (fake scene)', () => {
  it('places the aura on the sprite in the overlay band', () => {
    const scene = createFakeScene();
    const player = new Player(scene, 2, 1);

    player.activateShield();

    const aura = scene.graphics[1];
    const pos = gridToScreen(2, 1);
    expect(player.hasShield).toBe(true);
    expect(aura.depth).toBe(shieldDepth());
    expect(aura.x).toBe(pos.x);
    expect(aura.y).toBe(pos.y);
  });

  it('keeps the aura glued to the sprite through the middle of a hop', () => {
    const scene = createFakeScene();
    const player = new Player(scene, 0, 0);
    player.activateShield();
    const aura = scene.graphics[1];

    // Hold onto the hop's counter tween so the hop can be stepped by hand
    // (the fake's default addCounter would complete it instantly).
    let hopTween: Record<string, unknown> | undefined;
    const tweens = scene.tweens as unknown as {
      addCounter: (config: Record<string, unknown>) => {
        getValue: () => unknown;
        stop: () => void;
        destroy: () => void;
      };
    };
    tweens.addCounter = (config) => {
      hopTween = config;
      return { getValue: () => 0, stop() {}, destroy() {} };
    };

    player.hop('down-left'); // (0, 0) → (1, 0)
    expect(hopTween).toBeDefined();

    const onUpdate = hopTween?.onUpdate as (counter: { getValue: () => number }) => void;
    onUpdate({ getValue: () => 0.5 });

    const from = gridToScreen(0, 0);
    const to = gridToScreen(1, 0);
    // Halfway along the hop the sprite has left its starting cube...
    expect(player.graphics.x).toBeCloseTo((from.x + to.x) / 2);
    expect(player.graphics.x).not.toBe(from.x);
    // ...and the aura moved with it, arc included.
    expect(aura.x).toBe(player.graphics.x);
    expect(aura.y).toBe(player.graphics.y);
    expect(aura.y).toBeLessThan((from.y + to.y) / 2);
  });

  it('consumeShield removes the aura and clears the flag', () => {
    const scene = createFakeScene();
    const player = new Player(scene, 0, 0);
    player.activateShield();
    const aura = scene.graphics[1];

    player.consumeShield();

    expect(player.hasShield).toBe(false);
    expect(aura.destroyed).toBe(true);
  });

  it('repositions the aura when the player respawns on another cube', () => {
    const scene = createFakeScene();
    const player = new Player(scene, 2, 2);
    player.activateShield();
    const aura = scene.graphics[1];

    player.respawnAt(0, 0);

    const pos = gridToScreen(0, 0);
    expect(aura.x).toBe(pos.x);
    expect(aura.y).toBe(pos.y);
  });
});
