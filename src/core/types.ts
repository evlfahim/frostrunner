export type TileType = 'floor' | 'frost' | 'warm' | 'goal'

export interface Tile {
  type: TileType
  /** true once a warm tile has been triggered (melts adjacent frost) */
  triggered: boolean
}

export interface Grid {
  width: number
  height: number
  /** row-major, length width * height */
  tiles: Tile[]
}

export interface Runner {
  x: number
  y: number
}

export type GameStatus = 'playing' | 'won' | 'lost'

export interface GameState {
  seed: number
  grid: Grid
  runner: Runner
  tick: number
  score: number
  heat: number
  combo: number
  status: GameStatus
  /** count of frost tiles melted so far */
  frostMelted: number
  /** highest combo reached this run */
  maxCombo: number
}

export interface StepInput {
  dx?: number
  dy?: number
}

export interface LevelSummary {
  status: GameStatus
  score: number
  ticks: number
  frostMelted: number
  maxCombo: number
  heat: number
}

export interface GameSnapshot {
  seed: number
  tick: number
  score: number
  heat: number
  heatMax: number
  combo: number
  maxCombo: number
  status: GameStatus
  runner: Runner
  grid: Grid
  frostMelted: number
  /** present once the level is complete (won) */
  summary: LevelSummary | null
}
