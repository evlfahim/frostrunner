import { createRng, generateGrid } from './engine'
import type { GameState, Grid } from './types'

export interface LevelSpec {
  seed: number
  level: number
  width: number
  height: number
  grid: Grid
}

/** Deterministic procedural level: difficulty scales with level number. */
export function generateLevel(seed: number, level: number): LevelSpec {
  const lvl = Math.max(1, Math.floor(level))
  const width = 12 + Math.min(6, Math.floor((lvl - 1) / 2))
  const height = 7 + Math.min(3, Math.floor((lvl - 1) / 3))
  // Derive a per-level seed so levels are independent but reproducible
  const levelSeed = (seed ^ Math.imul(lvl, 0x9e3779b1)) >>> 0
  const grid = generateGrid(levelSeed, width, height)
  // Difficulty: more frost on higher levels (deterministic via rng)
  const rng = createRng(levelSeed ^ 0x51f15e)
  const frostChance = Math.min(0.4, 0.18 + lvl * 0.03)
  for (let i = 0; i < grid.tiles.length; i++) {
    const t = grid.tiles[i]
    if (t.type === 'floor' && rng() < frostChance * 0.5) {
      grid.tiles[i] = { type: 'frost', triggered: false }
    }
  }
  return { seed: levelSeed, level: lvl, width, height, grid }
}

/** Create a fresh game for a procedural level. */
export function createLevelGame(seed: number, level: number): GameState {
  const spec = generateLevel(seed, level)
  const mid = Math.floor(spec.height / 2)
  return {
    seed: spec.seed,
    grid: spec.grid,
    runner: { x: 0, y: mid },
    tick: 0,
    score: 0,
    heat: 0,
    combo: 0,
    maxCombo: 0,
    status: 'playing',
    frostMelted: 0,
  }
}
