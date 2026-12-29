import { describe, it, expect, vi } from 'vitest';
import { createFakeScene } from './helpers/fakeScene';
import { Cube } from '../src/entities/Cube';
import { Shield } from '../src/entities/Shield';
import { Disk } from '../src/entities/Disk';
import { Player } from '../src/entities/Player';
import { RedBall } from '../src/entities/enemies/RedBall';
import { ScoreSystem } from '../src/systems/ScoreSystem';
import { PowerupManager } from '../src/systems/PowerupManager';
import type { Pyramid } from '../src/entities/Pyramid';
import {
  cubeDepth,
  powerupDepth,
  diskDepth,
  enemyDepth,
  playerDepth,
  shieldDepth,
  uiDepth
} from '../src/rules/depth';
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

  it('places the player in the entity band above enemies on its row', () => {
    const scene = createFakeScene();
    const player = new Player(scene, 0, 0);

    expect(player.graphics.depth).toBe(playerDepth(0));
    expect(player.graphics.depth).toBeGreaterThan(enemyDepth(0));
    expect(player.graphics.depth).toBeGreaterThan(powerupDepth(PYRAMID_ROWS + 1));
  });

  it('updates the player depth to the landing row after a hop', () => {
    const scene = createFakeScene();
    const player = new Player(scene, 0, 0);

    player.hop('down-left');
    // The fake scene runs the hop to completion; depth must now match row 1.
    expect(player.row).toBe(1);
    expect(player.graphics.depth).toBe(playerDepth(1));
  });

  it('keeps an enemy depth on its landing row as it hops down', () => {
    const scene = createFakeScene();
    const ball = new RedBall(scene, 0, 0);

    expect(ball.graphics.depth).toBe(enemyDepth(0));

    // scene.time.events[0] is RedBall's move timer (its entry tween ran
    // synchronously during construction).
    scene.time.events[0].callback();

    expect(ball.row).toBe(1);
    expect(ball.graphics.depth).toBe(enemyDepth(1));
  });

  it('renders the shield aura in the overlay band above every entity', () => {
    const scene = createFakeScene();
    const player = new Player(scene, 2, 0);
    player.activateShield();

    const shieldGraphics = scene.graphics[1];
    expect(shieldGraphics.depth).toBe(shieldDepth());
    expect(shieldGraphics.depth).toBeGreaterThan(playerDepth(PYRAMID_ROWS + 1));
  });

  it('renders the score HUD and floating callouts in the UI band', () => {
    const scene = createFakeScene();
    const scores = new ScoreSystem(scene);

    expect(scene.texts[0].depth).toBe(uiDepth());
    expect(scene.texts[1].depth).toBe(uiDepth());

    scores.addCubeScore();
    scores.addLevelBonus(1);
    scores.addEnemyDefeatScore(1);

    for (const text of scene.texts) {
      expect(text.depth).toBe(uiDepth());
    }
    expect(scene.texts[2].text).toBe('+25');
  });

  it('renders powerup notifications in the UI band above the board', () => {
    const scene = createFakeScene();
    const manager = new PowerupManager(scene, { isCubeColored: () => false } as unknown as Pyramid);
    const player = new Player(scene, 0, 0);

    scene.game.loop.delta = 10000; // reach the spawn interval in one update
    manager.update(player);

    const notification = scene.texts[0];
    expect(notification.text).toBe('Powerup Spawned!');
    expect(notification.depth).toBe(uiDepth());
    expect(notification.depth).toBeGreaterThan(cubeDepth(PYRAMID_ROWS + 1));
  });
});
