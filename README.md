# FrostRunner

A browser runner where temperature, not just speed, decides which paths are open: frost blocks tiles, warm tiles melt them, and the runner must route heat through the level.

![Desktop screenshot](docs/screenshots/desktop.png)

![Mobile screenshot](docs/screenshots/mobile.png)

## Why FrostRunner

| Approach | Limitation | FrostRunner |
| --- | --- | --- |
| Generic endless runners | One-note obstacles; no spatial puzzle | Temperature is the mechanic — frost/warm tiles shape the path |
| Temperature-only puzzles | No runner loop, no score/combo | Grid runner with deterministic ticks, heat meter and combos |
| Plugin-heavy engines | Logic coupled to rendering | Framework-free core (`src/core`) with a small API, DOM rendering separate |

## Features

- Grid-based runner with deterministic tick simulation
- Frost tiles block movement; warm tiles melt adjacent frost and open paths
- Heat meter and combo system for warm-tile chains
- Procedural levels with seeded RNG (replayable) and solvability checks
- Keyboard and touch controls with pause/restart
- Core engine separated from DOM rendering for plugin reuse
- Score, best-run persistence (localStorage), and level-complete summary
- Accessible color-blind-safe temperature palette and reduced-motion support

## Install and run

```bash
npm install
npm run dev      # start the Vite dev server
```

Then open the printed local URL (usually http://localhost:5173).

Other scripts:

```bash
npm run build    # type-check (tsc) + production build into dist/
npm run preview  # serve the production build locally
```

## Tests

```bash
npm test
```

Tests live in `tests/` and cover the engine (frost blocking, warm melting, movement, score, heat, combo, level-complete summary), procedural levels, persistence, accessibility (palette/reduced-motion), the UI's lost-state rendering, and the plugin entry point.

## How to play

- Arrow keys / WASD or the on-screen D-pad to move.
- **Frost** tiles block movement. **Warm** tiles melt adjacent frost and open paths.
- Reaching the **goal** tile wins the level. Heat builds with warm-tile chains (combo) and decays over time; higher levels get bigger, frostier grids.
- `P` / `Escape` pauses; the summary overlay shows score, ticks, frost melted, max combo and heat on level completion. Best run is persisted in `localStorage`.

## Architecture

- `src/core/` — framework-free engine: seeded RNG, grid state, frost/warm tiles, `step()`, procedural levels, best-run persistence. No DOM access.
- `src/ui/` — DOM rendering (`GameUI`) that renders core snapshots and forwards keyboard/touch input.
- `src/main.ts` — entry point that mounts the UI.

## Becoming a plugin

`src/core/index.ts` is the plugin entry point. It exports a small, framework-free API:

```ts
import { createGame, step, input, snapshot } from './src/core'

const state = createGame(42, 12, 7)      // seeded, deterministic
step(state, input(1, 0))                  // move right one tick
const view = snapshot(state)              // deep-copied, render-ready view
```

Also exported: `generateGrid`, `createRng`, `tileAt`, `setTile`, `buildSummary`, `HEAT_MAX`, `HEAT_PER_WARM`, `HEAT_DECAY`, `generateLevel`, `createLevelGame`, `isSolvable`, `isGoalReachableStatic`, `loadBestRun`, `saveBestRun`, `BEST_RUN_KEY`, and all core types.

Because the core has no DOM dependencies, it can be reused as:

- a **browser plugin** — import `src/core` from any web app and render `snapshot()` however you like;
- a **Node/CLI runner** — import `src/core` in a Node script (TypeScript via tsx/ts-node, or compile first) and drive the game headlessly;
- a **game-jam module** — drop `src/core` into a jam project and wire it to any renderer.

Persistence is injectable: pass any object with `getItem`/`setItem` (e.g. `localStorage`, `sessionStorage`, or an in-memory shim) to `loadBestRun`/`saveBestRun`.

## Accessibility

Uses the Okabe-Ito color-blind-safe palette (frost `#56b4e9`, warm `#e69f00`, goal `#009e73`) with non-color shape cues (diagonal stripes for frost, radial dot for warm) and respects `prefers-reduced-motion`.

## Engine behavior notes

### No-input `step()`

Calling `step(state)` (or `step(state, {})` / `step(state, { dx: 0, dy: 0 })`) is a **no-op**: the game does not advance — no tick is consumed, no heat decays, no combo changes, and the runner does not move. The state is returned unchanged. This lets the UI poll the engine without advancing the simulation.

### Combo reset rules

- Stepping onto a **warm** tile that has not been triggered yet increments `combo` (and `maxCombo`), refills heat, and melts adjacent frost.
- Stepping onto an already-triggered warm tile does **not** increment the combo and does **not** re-melt frost; the combo is left unchanged.
- Stepping onto a plain floor or goal tile resets `combo` to `0`.
- Frost-blocked or out-of-bounds moves do not change the combo at all (no tick is consumed).
- Combo is only meaningful while `status === 'playing'`; once the game is won or lost, `step()` returns the state unchanged.
