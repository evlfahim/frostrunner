import { createRng, generateGrid } from './engine'
import type { GameState, Grid, Tile } from './types'

export interface LevelSpec {
  seed: number
  level: number
  width: number
  height: number
  grid: Grid
}

const MAX_ATTEMPTS = 64
const MAX_BFS_STATES = 200_000

function encode(tiles: Tile[]): string {
  let s = ''
  for (const t of tiles) s += t.type[0] + (t.triggered ? '1' : '0')
  return s
}

function decode(s: string): Tile[] {
  const tiles: Tile[] = []
  for (let i = 0; i < s.length; i += 2) {
    const c = s[i]
    const type = c === 'f' ? 'floor' : c === 'r' ? 'frost' : c === 'w' ? 'warm' : 'goal'
    tiles.push({ type, triggered: s[i + 1] === '1' })
  }
  return tiles
}

/** Static check: goal reachable through non-frost tiles (ignoring warm melting). */
export function isGoalReachableStatic(grid: Grid, startX: number, startY: number): boolean {
  const { width, height } = grid
  const goalX = width - 1
  const goalY = Math.floor(height / 2)
  const visited = new Set<number>([startY * width + startX])
  const queue = [startY * width + startX]
  let head = 0
  while (head < queue.length) {
    const cur = queue[head++]
    const cx = cur % width
    const cy = Math.floor(cur / width)
    if (cx === goalX && cy === goalY) return true
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = cx + dx
      const ny = cy + dy
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
      const idx = ny * width + nx
      if (visited.has(idx)) continue
      if (grid.tiles[idx].type === 'frost') continue
      visited.add(idx)
      queue.push(idx)
    }
  }
  return false
}

/**
 * BFS over (runner position, grid with triggered flags) states.
 * Returns true if the goal tile is reachable from the start.
 */
export function isSolvable(grid: Grid, startX: number, startY: number): boolean {
  const { width, height } = grid
  const goalX = width - 1
  const goalY = Math.floor(height / 2)
  const startEnc = encode(grid.tiles)
  const visited = new Set<string>([`${startX},${startY}|${startEnc}`])
  const queue: Array<{ x: number; y: number; enc: string }> = [{ x: startX, y: startY, enc: startEnc }]
  let head = 0
  let states = 0
  while (head < queue.length) {
    const cur = queue[head++]
    if (cur.x === goalX && cur.y === goalY) return true
    if (++states > MAX_BFS_STATES) return false
    const tiles = decode(cur.enc)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nx = cur.x + dx
      const ny = cur.y + dy
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
      const target = tiles[ny * width + nx]
      if (target.type === 'frost') continue
      const newTiles = tiles.map((t) => ({ ...t }))
      const newTarget = newTiles[ny * width + nx]
      if (newTarget.type === 'warm' && !newTarget.triggered) {
        newTarget.triggered = true
        for (const [mx, my] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const px = nx + mx
          const py = ny + my
          if (px < 0 || py < 0 || px >= width || py >= height) continue
          const pt = newTiles[py * width + px]
          if (pt.type === 'frost') newTiles[py * width + px] = { type: 'floor', triggered: false }
        }
      }
      const enc = encode(newTiles)
      const key = `${nx},${ny}|${enc}`
      if (visited.has(key)) continue
      visited.add(key)
      queue.push({ x: nx, y: ny, enc })
    }
  }
  return false
}

function buildGrid(levelSeed: number, width: number, height: number, lvl: number): Grid {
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
  return grid
}

/** Deterministic procedural level: difficulty scales with level number. */
export function generateLevel(seed: number, level: number): LevelSpec {
  const lvl = Math.max(1, Math.floor(level))
  const width = 12 + Math.min(6, Math.floor((lvl - 1) / 2))
  const height = 7 + Math.min(3, Math.floor((lvl - 1) / 3))
  const mid = Math.floor(height / 2)
  const baseSeed = (seed ^ Math.imul(lvl, 0x9e3779b1)) >>> 0

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const levelSeed = (baseSeed ^ Math.imul(attempt + 1, 0x85ebca6b)) >>> 0
    const grid = buildGrid(levelSeed, width, height, lvl)
    // Start tile must be floor (not frost)
    const startIdx = mid * width
    if (grid.tiles[startIdx].type === 'frost') {
      grid.tiles[startIdx] = { type: 'floor', triggered: false }
    }
    if (isGoalReachableStatic(grid, 0, mid) && isSolvable(grid, 0, mid)) {
      return { seed: levelSeed, level: lvl, width, height, grid }
    }
  }

  // Fallback: guaranteed-solvable level (no frost, warm tile near start)
  const levelSeed = baseSeed
  const grid = generateGrid(levelSeed, width, height)
  for (let i = 0; i < grid.tiles.length; i++) {
    if (grid.tiles[i].type === 'frost') grid.tiles[i] = { type: 'floor', triggered: false }
  }
  grid.tiles[mid * width] = { type: 'floor', triggered: false }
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
