# Changelog

All notable changes to this project are documented here. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-12-05

First public release.

### Added

- Grid-based runner with deterministic tick simulation (seeded RNG)
- Frost tiles block movement; warm tiles melt adjacent frost and open paths
- Heat meter with decay and warm-tile refills; combo system for warm-tile chains
- Procedural level generation with seeded RNG and BFS solvability checks (start tile forced to floor; goal reachability verified)
- Keyboard (arrows/WASD) and touch (on-screen D-pad) controls with pause/restart
- Framework-free core (`src/core`) separated from DOM rendering (`src/ui`)
- Score, best-run persistence via localStorage, and level-complete summary overlay
- Color-blind-safe Okabe-Ito palette with non-color shape cues and `prefers-reduced-motion` support
- Plugin entry point (`src/core/index.ts`) exporting `createGame`, `step`, `input`, `snapshot` plus level/persistence helpers
- `lost` status on heat exhaustion and on no-move deadlock
