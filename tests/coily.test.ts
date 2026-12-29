import { describe, it, expect, vi, afterEach } from 'vitest';
import { createFakeScene, holdNextTween } from './helpers/fakeScene';
import { Coily } from '../src/entities/enemies/Coily';

describe('Coily (fake scene)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('drops in from above the top cube before it is collidable or starts moving', () => {
    const scene = createFakeScene();
    const entry = holdNextTween(scene);

    const coily = new Coily(scene, 0, 0);
    expect(entry.taken()).toBeDefined();
    expect(coily.isAtPosition(0, 0)).toBe(false); // still descending
    expect(scene.time.events).toHaveLength(0); // no move timer until it lands

    entry.release();
    expect(coily.isAtPosition(0, 0)).toBe(true);
    expect(scene.time.events).toHaveLength(1); // move timer starts on landing
  });

  it('keeps its normal move cadence after hatching into the snake', () => {
    const scene = createFakeScene();
    const coily = new Coily(scene, 0, 0);
    const moveTimer = scene.time.events[0];
    expect(moveTimer.delay).toBe(600);

    // Bounce straight down the left edge: random ≤ 0.5 → goRight is false.
    vi.spyOn(Math, 'random').mockReturnValue(0.4);
    for (let i = 0; i < 7; i++) moveTimer.callback();

    expect(coily.getIsEgg()).toBe(false); // hatched at the bottom
    expect(moveTimer.delay).toBe(600); // hatching does not speed Coily up
  });
});
