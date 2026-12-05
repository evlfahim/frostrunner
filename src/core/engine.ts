import type { GameState, Grid, Runner, StepInput, Tile, TileType } from './types'

/** Deterministic seeded RNG (mulberry32). */
export function createRng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function tileAt(grid: Grid, x: number, y: number): Tile | null {
  if (x < 0 || y < 0 || x >= grid.width || y >= grid.height) return null
  return grid.tiles[y * grid.width + x]
}

export function setTile(grid: Grid, x: number, y: number, tile: Tile): void {
  grid.tiles[y * grid.width + x] = tile
}

function makeTile(type: TileType): Tile {
  return { type, triggered: false }
}

/** Generate a grid: start at (0, mid), goal at (width-1, mid), frost/warm scattered. */
export function generateGrid(seed: number, width: number, height: number): Grid {
  const rng = createRng(seed)
  const tiles: Tile[] = []
  const mid = Math.floor(height / 2)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let type: TileType = 'floor'
      if (x === 0 && y === mid) type = 'floor' // start
      else if (x === width - 1 && y === mid) type = 'goal'
      else {
        const r = rng()
        if (r < 0.22) type = 'frost'
        else if (r < 0.34) type = 'warm'
        else type = 'floor'
      }
      tiles.push(makeTile(type))
    }
  }
  // Guarantee a warm tile near the start so melting is reachable
  const warmX = Math.min(2, width - 2)
  const warmY = mid
  if (tiles[warmY * width + warmX].type !== 'warm') {
    tiles[warmY * width + warmX] = makeTile('warm')
  }
  return { width, height, tiles }
}

export const HEAT_MAX = 100
export const HEAT_PER_WARM = 25
export const HEAT_DECAY = 3

export function createGame(seed = 1, width = 12, height = 7): GameState {
  const grid = generateGrid(seed, width, height)
  const mid = Math.floor(height / 2)
  const runner: Runner = { x: 0, y: mid }
  return {
    seed,
    grid,
    runner,
    tick: 0,
    score: 0,
    heat: 0,
    combo: 0,
    maxCombo: 0,
    status: 'playing',
    frostMelted: 0,
  }
}

function meltAdjacentFrost(state: GameState, x: number, y: number): number {
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  let melted = 0
  for (const [dx, dy] of dirs) {
    const nx = x + dx
    const ny = y + dy
    const t = tileAt(state.grid, nx, ny)
    if (t && t.type === 'frost') {
      setTile(state.grid, nx, ny, makeTile('floor'))
      melted++
    }
  }
  return melted
}

function hasLegalMove(state: GameState): boolean {
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  for (const [dx, dy] of dirs) {
    const t = tileAt(state.grid, state.runner.x + dx, state.runner.y + dy)
    if (t && t.type !== 'frost') return true
  }
  return false
}

/** Advance the game one tick. Returns the (mutated) state for convenience. */
export function step(state: GameState, input: StepInput = {}): GameState {
  if (state.status !== 'playing') return state
  const dx = Math.sign(input.dx ?? 0)
  const dy = Math.sign(input.dy ?? 0)
  if (dx === 0 && dy === 0) return state

  const nx = state.runner.x + dx
  const ny = state.runner.y + dy
  const target = tileAt(state.grid, nx, ny)

  if (target && target.type === 'frost') {
    // Frost blocks movement; no tick advance. If no legal moves remain, the runner is deadlocked.
    if (!hasLegalMove(state)) state.status = 'lost'
    return state
  }
  if (!target) {
    // Out of bounds: stay, count as a lost move? Just no-op.
    if (!hasLegalMove(state)) state.status = 'lost'
    return state
  }

  const heatBefore = state.heat
  state.runner = { x: nx, y: ny }
  state.tick++
  state.score += 1
  state.heat = Math.max(0, state.heat - HEAT_DECAY)

  if (target.type === 'warm' && !target.triggered) {
    target.triggered = true
    const melted = meltAdjacentFrost(state, nx, ny)
    state.frostMelted += melted
    state.score += melted * 10
    state.heat = Math.min(HEAT_MAX, state.heat + HEAT_PER_WARM)
    state.combo += 1
    state.maxCombo = Math.max(state.maxCombo, state.combo)
  } else if (target.type === 'warm') {
    // Re-stepping on a triggered warm tile: no extra melt
  } else {
    state.combo = 0
  }

  if (target.type === 'goal') {
    state.status = 'won'
    state.score += 100
  } else if (state.status === 'playing' && heatBefore > 0 && state.heat === 0) {
    // Heat exhausted by decay (and not refilled by a warm tile) -> lost
    state.status = 'lost'
  } else if (state.status === 'playing' && !hasLegalMove(state)) {
    // No legal moves remain: heat/path exhausted -> lost
    state.status = 'lost'
  }

  return state
}

export function buildSummary(state: GameState) {
  return {
    status: state.status,
    score: state.score,
    ticks: state.tick,
    frostMelted: state.frostMelted,
    maxCombo: state.maxCombo,
    heat: state.heat,
  }
}

export function snapshot(state: GameState) {
  return {
    seed: state.seed,
    tick: state.tick,
    score: state.score,
    heat: state.heat,
    heatMax: HEAT_MAX,
    combo: state.combo,
    maxCombo: state.maxCombo,
    status: state.status,
    runner: { ...state.runner },
    grid: {
      width: state.grid.width,
      height: state.grid.height,
      tiles: state.grid.tiles.map((t) => ({ ...t })),
    },
    frostMelted: state.frostMelted,
    summary: state.status !== 'playing' ? buildSummary(state) : null,
  }
}
