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
}

export interface StepInput {
  dx?: number
  dy?: number
}

export interface GameSnapshot {
  seed: number
  tick: number
  score: number
  heat: number
  combo: number
  status: GameStatus
  runner: Runner
  grid: Grid
  frostMelted: number
}
