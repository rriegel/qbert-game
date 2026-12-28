import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Architecture guard: rule modules under src/rules must stay Phaser-free so they
 * can be exercised in Vitest's node environment. Systems/entities own Phaser
 * state and rendering; rules hold the decisions.
 */

const RULES_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/rules');

const PHASER_IMPORT_PATTERNS: RegExp[] = [
  /^\s*import\s+.*\bfrom\s+['"]phaser(?:\/[^'"]*)?['"]/, // import X from 'phaser'
  /^\s*import\s+['"]phaser(?:\/[^'"]*)?['"]/,            // import 'phaser'
  /^\s*export\s+.*\bfrom\s+['"]phaser(?:\/[^'"]*)?['"]/, // export ... from 'phaser'
  /\brequire\(\s*['"]phaser(?:\/[^'"]*)?['"]\s*\)/       // require('phaser')
];

function ruleFiles(): string[] {
  if (!fs.existsSync(RULES_DIR)) return [];
  const files: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.ts')) files.push(full);
    }
  };
  walk(RULES_DIR);
  return files;
}

function phaserImportLines(file: string): number[] {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const hits: number[] = [];
  lines.forEach((line, index) => {
    if (PHASER_IMPORT_PATTERNS.some((pattern) => pattern.test(line))) {
      hits.push(index + 1);
    }
  });
  return hits;
}

describe('architecture: src/rules is Phaser-free', () => {
  it('has a rules directory', () => {
    expect(fs.existsSync(RULES_DIR)).toBe(true);
  });

  it('no module under src/rules imports phaser', () => {
    const offenders = ruleFiles().flatMap((file) =>
      phaserImportLines(file).map((line) => `${path.relative(RULES_DIR, file)}:${line}`)
    );
    expect(offenders).toEqual([]);
  });
});
