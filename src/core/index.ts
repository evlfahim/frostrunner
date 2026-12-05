/**
 * FrostRunner core — framework-free plugin entry point.
 *
 * Public API:
 *   createGame(seed?, width?, height?)  — fresh game state
 *   input(dx, dy)                       — build a StepInput
 *   step(state, input?)                 — advance one tick
 *   snapshot(state)                     — deep-copied, render-ready view
 *
 * Also re-exports procedural levels and best-run persistence.
 */

export {
  createGame,
  step,
  snapshot,
  generateGrid,
  createRng,
  tileAt,
  setTile,
  buildSummary,
  HEAT_MAX,
  HEAT_PER_WARM,
  HEAT_DECAY,
} from './engine'

export { generateLevel, createLevelGame, isSolvable, isGoalReachableStatic } from './levels'
export type { LevelSpec } from './levels'

export { loadBestRun, saveBestRun, BEST_RUN_KEY } from './persistence'
export type { BestRun, StorageLike } from './persistence'

export type {
  GameState,
  GameSnapshot,
  GameStatus,
  Grid,
  LevelSummary,
  Runner,
  StepInput,
  Tile,
  TileType,
} from './types'

import type { StepInput } from './types'

/** Build a StepInput from direction components (normalized to -1/0/1 by step). */
export function input(dx = 0, dy = 0): StepInput {
  return { dx, dy }
}
