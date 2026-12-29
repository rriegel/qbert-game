import { describe, it, expect, vi } from 'vitest';
import { createFakeScene } from './helpers/fakeScene';
import { Cube } from '../src/entities/Cube';
import { Shield } from '../src/entities/Shield';
import { Disk } from '../src/entities/Disk';
import { cubeDepth, powerupDepth, diskDepth } from '../src/rules/depth';
import { PYRAMID_ROWS } from '../src/config/constants';

// Cubes use Phaser.Geom.Point, discs use Phaser.Display.Color — both are
// runtime uses of Phaser inside render(), so node tests stub them minimally.
vi.mock('phaser', () => ({
  default: {
    Geom: {
      Point: class Point {
        constructor(public x: number, public y: number) {}
      }
    },
    Display: {
      Color: {
        HSVToRGB: () => ({ color: 0xffffff })
      }
    }
  }
}));

describe('depth wiring (fake scene)', () => {
  it('places every cube in the board band by its row', () => {
    const scene = createFakeScene();
    for (let row = 0; row < PYRAMID_ROWS; row++) {
      new Cube(scene, row, 0, 1);
    }

    expect(scene.graphics.map((g) => g.depth)).toEqual(
      Array.from({ length: PYRAMID_ROWS }, (_, row) => cubeDepth(row))
    );
  });

  it('places buff powerups in the powerup band, above the whole board', () => {
    const scene = createFakeScene();
    new Shield(scene, 3, 0);

    expect(scene.graphics[0].depth).toBe(powerupDepth(3));
    expect(scene.graphics[0].depth).toBeGreaterThan(cubeDepth(PYRAMID_ROWS - 1));
  });

  it('places discs in the powerup band above buffs on the same row', () => {
    const scene = createFakeScene();
    new Disk(scene, 4, 4, 'right');

    expect(scene.graphics[0].depth).toBe(diskDepth(4));
    expect(scene.graphics[0].depth).toBeGreaterThan(powerupDepth(4));
    expect(scene.graphics[0].depth).toBeGreaterThan(cubeDepth(PYRAMID_ROWS - 1));
  });
});
