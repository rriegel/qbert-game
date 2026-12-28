import { describe, it, expect } from 'vitest';
import {
  CollisionGate,
  enemyHopDuration,
  pickEnemySpawn,
  spawnIntervalForLevel,
  COLLISION_COOLDOWN_MS,
  MIN_FRAMES_BETWEEN_COLLISIONS
} from '../src/rules/enemyRules';

describe('pickEnemySpawn', () => {
  describe('level 1', () => {
    it('always spawns a redball regardless of rand', () => {
      for (const rand of [0, 0.1, 0.29, 0.3, 0.59, 0.6, 0.99]) {
        expect(pickEnemySpawn(1, rand, 0.9)).toEqual({ kind: 'redball', row: 0, col: 0 });
      }
    });
  });

  describe('level 2', () => {
    it('spawns coily when rand < 0.6', () => {
      expect(pickEnemySpawn(2, 0, 0.9)).toEqual({ kind: 'coily', row: 0, col: 0 });
      expect(pickEnemySpawn(2, 0.59, 0.9)).toEqual({ kind: 'coily', row: 0, col: 0 });
    });

    it('spawns redball when rand >= 0.6', () => {
      expect(pickEnemySpawn(2, 0.6, 0.9)).toEqual({ kind: 'redball', row: 0, col: 0 });
      expect(pickEnemySpawn(2, 0.99, 0.9)).toEqual({ kind: 'redball', row: 0, col: 0 });
    });

    it('never spawns slick', () => {
      expect(pickEnemySpawn(2, 0.29, 0.9).kind).toBe('coily');
    });
  });

  describe.each([3, 5])('level %i', (level) => {
    it('spawns slick at row 6 col 0 when rand < 0.3 and sideRand > 0.5', () => {
      expect(pickEnemySpawn(level, 0, 0.51)).toEqual({ kind: 'slick', row: 6, col: 0 });
      expect(pickEnemySpawn(level, 0.29, 0.9)).toEqual({ kind: 'slick', row: 6, col: 0 });
    });

    it('spawns slick at row 6 col 6 when rand < 0.3 and sideRand <= 0.5', () => {
      expect(pickEnemySpawn(level, 0, 0.5)).toEqual({ kind: 'slick', row: 6, col: 6 });
      expect(pickEnemySpawn(level, 0.29, 0.1)).toEqual({ kind: 'slick', row: 6, col: 6 });
    });

    it('spawns coily when 0.3 <= rand < 0.6', () => {
      expect(pickEnemySpawn(level, 0.3, 0.9)).toEqual({ kind: 'coily', row: 0, col: 0 });
      expect(pickEnemySpawn(level, 0.59, 0.9)).toEqual({ kind: 'coily', row: 0, col: 0 });
    });

    it('spawns redball when rand >= 0.6', () => {
      expect(pickEnemySpawn(level, 0.6, 0.9)).toEqual({ kind: 'redball', row: 0, col: 0 });
      expect(pickEnemySpawn(level, 0.99, 0.9)).toEqual({ kind: 'redball', row: 0, col: 0 });
    });
  });

  describe('exact boundaries', () => {
    it('rand = 0.3 is coily at level 3 (not slick)', () => {
      expect(pickEnemySpawn(3, 0.3, 0.9)).toEqual({ kind: 'coily', row: 0, col: 0 });
    });

    it('rand = 0.6 is redball at level 3 (not coily)', () => {
      expect(pickEnemySpawn(3, 0.6, 0.9)).toEqual({ kind: 'redball', row: 0, col: 0 });
    });

    it('rand = 0.3 is coily at level 2 and rand = 0.6 is redball', () => {
      expect(pickEnemySpawn(2, 0.3, 0.9)).toEqual({ kind: 'coily', row: 0, col: 0 });
      expect(pickEnemySpawn(2, 0.6, 0.9)).toEqual({ kind: 'redball', row: 0, col: 0 });
    });
  });

  it('level 0 behaves as redball', () => {
    expect(pickEnemySpawn(0, 0, 0.9)).toEqual({ kind: 'redball', row: 0, col: 0 });
    expect(pickEnemySpawn(0, 0.59, 0.9)).toEqual({ kind: 'redball', row: 0, col: 0 });
  });
});

describe('spawnIntervalForLevel', () => {
  it.each([
    [1, 5000],
    [2, 4500],
    [3, 4000],
    [4, 3500],
    [5, 3000],
    [6, 2500],
    [7, 2000],
    [10, 2000],
    [100, 2000]
  ])('level %i → %i ms', (level, expected) => {
    expect(spawnIntervalForLevel(level)).toBe(expected);
  });
});

describe('enemyHopDuration', () => {
  it('returns base duration at multiplier 1', () => {
    expect(enemyHopDuration(400, 1)).toBe(400);
  });

  it('doubles duration at half speed', () => {
    expect(enemyHopDuration(400, 0.5)).toBe(800);
  });

  it('halves duration at double speed', () => {
    expect(enemyHopDuration(400, 2)).toBe(200);
  });
});

describe('CollisionGate', () => {
  it('defaults to a 5000ms cooldown and 120 min frames', () => {
    const gate = new CollisionGate();
    expect(gate.cooldownMs).toBe(COLLISION_COOLDOWN_MS);
    expect(gate.minFrames).toBe(MIN_FRAMES_BETWEEN_COLLISIONS);
    expect(gate.cooldownMs).toBe(5000);
    expect(gate.minFrames).toBe(120);
  });

  it('starts in the same state as the old EnemyManager fields', () => {
    const gate = new CollisionGate();
    expect(gate.framesSinceCollision).toBe(999);
    expect(gate.lastCollisionTime).toBe(0);
  });

  it('rejects at scene time 0 and 4000 during the initial grace window', () => {
    const gate = new CollisionGate();
    expect(gate.canAccept(0)).toBe(false);
    expect(gate.canAccept(4000)).toBe(false);
  });

  it('accepts at now=5001 with the initial frame count', () => {
    const gate = new CollisionGate();
    expect(gate.framesSinceCollision).toBeGreaterThanOrEqual(120);
    expect(gate.canAccept(5001)).toBe(true);
  });

  it('rejects at exactly the cooldown boundary', () => {
    const gate = new CollisionGate();
    expect(gate.canAccept(5000)).toBe(false);
  });

  it('rejects when time is fine but frames are too low', () => {
    const gate = new CollisionGate();
    gate.accept(0);
    gate.tick();
    expect(gate.framesSinceCollision).toBe(1);
    expect(gate.canAccept(10000)).toBe(false);
  });

  it('accept() resets frames so an immediate second canAccept at the same now fails', () => {
    const gate = new CollisionGate();
    gate.accept(10000);
    expect(gate.framesSinceCollision).toBe(0);
    expect(gate.canAccept(10000)).toBe(false);
  });

  it('accepts again after cooldown and min frames have both elapsed', () => {
    const gate = new CollisionGate();
    gate.accept(10000);
    for (let i = 0; i < 120; i++) gate.tick();
    expect(gate.framesSinceCollision).toBe(120);
    expect(gate.canAccept(15001)).toBe(true);
  });

  it('reset(now) re-locks until cooldown and frames pass', () => {
    const gate = new CollisionGate();
    gate.reset(20000);
    expect(gate.lastCollisionTime).toBe(20000);
    expect(gate.framesSinceCollision).toBe(0);
    expect(gate.canAccept(25000)).toBe(false);
    for (let i = 0; i < 120; i++) gate.tick();
    expect(gate.canAccept(25001)).toBe(true);
  });

  it('tick() increments frames since collision', () => {
    const gate = new CollisionGate({ minFrames: 3 });
    const before = gate.framesSinceCollision;
    gate.tick();
    gate.tick();
    expect(gate.framesSinceCollision).toBe(before + 2);
  });

  it('honors custom options', () => {
    const gate = new CollisionGate({ cooldownMs: 100, minFrames: 2 });
    expect(gate.cooldownMs).toBe(100);
    expect(gate.minFrames).toBe(2);
    expect(gate.canAccept(0)).toBe(false);
    expect(gate.canAccept(101)).toBe(true);
    gate.accept(101);
    expect(gate.canAccept(500)).toBe(false);
    gate.tick();
    gate.tick();
    expect(gate.framesSinceCollision).toBe(2);
    expect(gate.canAccept(500)).toBe(true);
  });
});
