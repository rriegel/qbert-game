/**
 * Pure random-selection helpers. Phaser-free — see src/rules/README.md.
 * Randomness is injected so callers and tests stay deterministic.
 */

export type Rng = () => number;

/**
 * Pick up to `count` distinct items from `items` using a partial Fisher-Yates
 * over a private copy of the array (input is never mutated).
 *
 * Every subset of size min(count, items.length) is equally likely, so it is
 * uniform over subsets. It consumes only `min(count, items.length)` rng draws —
 * fewer than a full shuffle (items.length - 1) when count < items.length.
 */
export function pickRandomSubset<T>(
  items: readonly T[],
  count: number,
  rng: Rng = Math.random
): T[] {
  if (count <= 0 || items.length === 0) {
    return [];
  }

  const pool = items.slice();
  const take = Math.min(Math.floor(count), pool.length);
  const result: T[] = [];

  for (let i = 0; i < take; i++) {
    const raw = i + Math.floor(rng() * (pool.length - i));
    const j = Math.min(Math.max(raw, i), pool.length - 1);
    const picked = pool[j];
    pool[j] = pool[i];
    pool[i] = picked;
    result.push(picked);
  }

  return result;
}
