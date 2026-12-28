import { describe, it, expect } from 'vitest';
import { directionFromKeys, InputKeys } from '../src/rules/input';

function noKeys(): InputKeys {
  const down = { isDown: false };
  return { up: down, left: down, down, right: down, W: down, A: down, S: down, D: down };
}

function withKeys(...names: (keyof InputKeys)[]): InputKeys {
  const keys = noKeys();
  for (const name of names) {
    keys[name] = { isDown: true };
  }
  return keys;
}

describe('input rules', () => {
  describe('directionFromKeys', () => {
    it('returns null when no key is down', () => {
      expect(directionFromKeys(noKeys())).toBeNull();
    });

    it('maps the up arrow to up-right', () => {
      expect(directionFromKeys(withKeys('up'))).toBe('up-right');
    });

    it('maps W to up-right', () => {
      expect(directionFromKeys(withKeys('W'))).toBe('up-right');
    });

    it('maps the left arrow to up-left', () => {
      expect(directionFromKeys(withKeys('left'))).toBe('up-left');
    });

    it('maps A to up-left', () => {
      expect(directionFromKeys(withKeys('A'))).toBe('up-left');
    });

    it('maps the down arrow to down-left', () => {
      expect(directionFromKeys(withKeys('down'))).toBe('down-left');
    });

    it('maps S to down-left', () => {
      expect(directionFromKeys(withKeys('S'))).toBe('down-left');
    });

    it('maps the right arrow to down-right', () => {
      expect(directionFromKeys(withKeys('right'))).toBe('down-right');
    });

    it('maps D to down-right', () => {
      expect(directionFromKeys(withKeys('D'))).toBe('down-right');
    });
  });

  describe('precedence', () => {
    it('prefers up over left', () => {
      expect(directionFromKeys(withKeys('left', 'up'))).toBe('up-right');
    });

    it('prefers left over down', () => {
      expect(directionFromKeys(withKeys('down', 'left'))).toBe('up-left');
    });

    it('prefers down over right', () => {
      expect(directionFromKeys(withKeys('right', 'down'))).toBe('down-left');
    });

    it('prefers arrows and WASD in the same order (up beats left via WASD too)', () => {
      expect(directionFromKeys(withKeys('A', 'W'))).toBe('up-right');
      expect(directionFromKeys(withKeys('S', 'A'))).toBe('up-left');
      expect(directionFromKeys(withKeys('D', 'S'))).toBe('down-left');
    });
  });
});
