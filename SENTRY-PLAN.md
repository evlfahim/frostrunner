# FrostRunner

> A browser runner where temperature, not just speed, decides which paths are open: frost blocks tiles, warm tiles melt them, and the runner must route heat through the level.

Task: FrostRunner: browser runner where frost blocks paths and warm tiles open them; better than generic runners by making temperature the mechanic #game #web _(idea from Jarvis)_

## Why it is better than what exists
- Generic endless runners with one-note obstacles
- Temperature-only puzzles with no runner loop
- Plugin-heavy engines that couple logic to rendering

## Features
- Grid-based runner with deterministic tick simulation
- Frost tiles block movement; warm tiles melt adjacent frost and open paths
- Heat meter and combo system for warm-tile chains
- Procedural levels with seeded RNG for replayability
- Keyboard and touch controls with pause/restart
- Core engine separated from DOM rendering for plugin reuse
- Score, best-run persistence, and level-complete summary
- Accessible color-blind-safe temperature palette

## Stack
Plain web app: TypeScript + Vite + Vitest, no paid services; core logic in src/core, UI in src/ui, tests in tests/

## Becoming a plugin
Expose src/core as a framework-free module with a small API (createGame, step, input, snapshot); wrap it as a browser plugin, game-jam module, or Node/CLI runner without touching rendering.

## Steps
- [x] 1. Set up project: npm create vite@latest frost-runner -- --template vanilla-ts; add vitest and run npm test
- [x] 2. Create src/core/types.ts and src/core/engine.ts with seeded RNG, grid state, frost/warm tiles, and step()
- [x] 3. Write failing tests for frost blocking, warm melting, movement, and score; run npm test
- [x] 4. Implement engine until tests pass; run npm test
- [x] 5. Add heat meter, combo, and level-complete state; run npm test
- [x] 6. Build Vite UI in src/ui that renders core snapshots and forwards keyboard/touch input
- [x] 7. Add seeded procedural level generation and best-run localStorage persistence
- [x] 8. Add pause, restart, and summary overlay; run npm run build
- [x] 9. Add color-blind-safe palette and reduced-motion support; run npm test
- [x] 10. Add plugin entry point src/core/index.ts exporting createGame/step/input/snapshot; run npm test
- [x] 11. Write README with how to run locally, how to test, and how to wrap the core as a plugin
- [x] 12. Add a solvability check in generateLevel (BFS over grid+runner+triggered states) and regenerate/retry the seed until the level is solvable
- [x] 13. Ensure the start tile is always floor (not frost) and verify the goal is reachable through non-frost tiles before accepting a level
- [x] 14. Wire 'lost' status on heat exhaustion: in src/core/engine.ts set status='lost' when heat meter hits zero (or is exhausted), add a failing test in tests/, run npm test
- [x] 15. Wire 'lost' status on no-move deadlock: set status='lost' when the runner has no valid moves (all adjacent tiles frost/blocked), add a test, run npm test
- [x] 16. Verify UI renders the 'lost' state and run npm test && npm run build
- [x] 17. Document no-input step() behavior and combo reset rules in the README
