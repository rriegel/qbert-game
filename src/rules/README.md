# src/rules — pure game rules

Phaser-free modules that hold the game's decisions (scoring, level progression, cube
colors, movement, spawning, collision timing, input mapping, render depth layering). Systems and entities keep
Phaser state and rendering and delegate every decision here.

## Rules

- **No `phaser` imports.** Enforced by `tests/architecture.test.ts`. A rule module
  imports only plain TypeScript and `src/config/constants.ts`.
- **Randomness is injected.** Accept `rng: () => number = Math.random` (or explicit
  random values) so tests are deterministic.
- **Behavior-preserving extractions.** Rules reproduce current behavior exactly, even
  where it looks surprising. Suspected bugs go on the open-questions list in the
  planning note for a human decision — not silently "fixed" during a refactor.
- **Values come from `src/config/constants.ts`**, not duplicated literals.

Tests live in `tests/<module>.test.ts`, written against the rule module directly.
