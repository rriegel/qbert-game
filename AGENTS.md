# AGENTS.md — Q*bert game

Phaser 3 + TypeScript + Vite recreation of the 1982 Q*bert arcade game. It is a static
browser game: `npm run build` emits plain assets to `dist/` that can be served by any
static host. There is no backend, no database, and no server runtime. Persistence is
`localStorage` only (`src/utils/Storage.ts`). CI runs the gates on every pull request
and push to `main` (`.github/workflows/ci.yml`, job `gates`).

## Commands

| Purpose | Command | Notes |
| --- | --- | --- |
| Dev server | `npm run dev` | Vite, hot reload |
| Tests (once) | `npx vitest run` | `npm test` is bare `vitest` and starts watch mode |
| Typecheck | `npx tsc --noEmit` | `tsconfig.json` also has `noEmit` |
| Build | `npm run build` | `tsc && vite build` → `dist/` |
| Coverage | `npm run test:coverage` | v8; no thresholds configured |

Tests run in Vitest's **node** environment (`vitest.config.ts`), `globals: true`, and the
`@` alias pointing at `src/` (also `@/*` in `tsconfig.json`). Current baseline: 193
tests in 13 files. There is no browser/jsdom environment — do not write tests that need
a DOM or a real Phaser instance. For wiring tests, use the fake-scene helper
(`tests/helpers/fakeScene.ts`); rules need no scene at all.

## CI

`.github/workflows/ci.yml` runs `npm ci`, `npx tsc --noEmit`, `npx vitest run`, and
`npm run build` on every pull request and push to `main` (job `gates`). Keep it in sync
with the local gates — a green local run should mean a green CI run. `main` requires the
`gates` check before merging.

## Architecture rule: `src/rules/` is the decision layer

`src/rules/` holds the pure, Phaser-free decisions: scoring, level progression, cube
colors, movement, input mapping, enemy spawn + collision gate, power-up spawn,
milestones, render depth layering (`depth.ts`), and life-loss respawn rules (`lifeLoss.ts`).

- No file under `src/rules/` may import `phaser`. `tests/architecture.test.ts` enforces
  this (it scans for `import`/`export`/`require` of `phaser`). A rule imports only plain
  TypeScript and `src/config/constants.ts`.
- Randomness is injected — accept `rng: () => number = Math.random` or explicit random
  values — so tests are deterministic.
- Values come from `src/config/constants.ts`; do not duplicate literals in rules.
- Scenes, systems and entities own Phaser state, tweens and rendering, and delegate
  every decision to the rules.
- New gameplay rules go in `src/rules/<name>.ts` with tests in `tests/<name>.test.ts`.

## Hot files — one editor at a time

These integrate everything; coordinate before touching them:

- `src/scenes/GameScene.ts`
- `src/main.ts`
- `src/config/constants.ts`
- `src/scenes/BootScene.ts`
- `package.json` / `package-lock.json`
- Entity base classes: `src/entities/enemies/Enemy.ts`, `src/entities/Powerup.ts`,
  `src/entities/Cube.ts`

## Behavior conventions

Refactors must be behavior-preserving: pin current behavior in tests even when it looks
surprising. Suspected bugs go on the **Open Questions** list in
`.hermes/plans/2026-08-16_qbert-game-implementation.md` for a human decision — never
silently "fixed" during a refactor. Known pinned quirks that tests currently lock in:

- `targetColorIndexForLevel` falls back to `targetColorIndex: 1` for level 6+.
- Enemy collisions are rejected during a 5s initial grace window
  (`CollisionGate` starts at `lastCollisionTime = 0`).
- Paintbrush power-ups only spawn on rows 1–5.
- Input precedence is up > left > down > right (visual-diamond layout: up/right-key
  mapping is `up`→up-right, `left`→up-left, `down`→down-left, `right`→down-right).

Before changing gameplay semantics, confirm with the user which side is the bug and
which is the spec.

## Commit and branch conventions

- One entity / one system / one behavior per commit (user preference).
- Commit after each completed task; leave the tree clean.
- `main` is merged via PRs from feature branches. Do not commit to `main` directly and
  do not push unless asked.

## Testing expectations

- New rules need direct unit tests in `tests/<module>.test.ts`.
- Systems and UI wiring are tested through `tests/helpers/fakeScene.ts` — a minimal
  `Phaser.Scene` double (synchronous tweens, recorded timers/texts, Proxy auto-stub
  graphics). Use it for wiring only, never to assert rendering. Existing examples:
  `tests/score-system.test.ts`, `tests/enemy-manager-wiring.test.ts`.
- `EnemyManager`'s import chain pulls in `Slick`, whose `render()` touches
  `Phaser.Geom.Point` at runtime, so node tests of systems mock phaser minimally
  (`vi.mock('phaser', ...)` with a `Geom.Point` stub) before importing them.
- Rendering and tween visuals are verified by `npx tsc --noEmit`, `npm run build`, and a
  human playtest — there are no visual assertions.
- Run all three gates (`npx vitest run`, `npx tsc --noEmit`, `npm run build`) before
  declaring a task done.

## Docs to keep in sync

When behavior, levels or controls change, update:

- `README.md` (phase list, controls)
- `docs/ARCHITECTURE.md`
- `docs/GAME_DESIGN.md`
- `docs/TECHNICAL_DESIGN.md`
- `src/rules/README.md`

## Privacy

The repo must stay free of personal paths, hostnames, email addresses and secrets. Use
placeholders such as `/path/to/repo` in docs and examples.
