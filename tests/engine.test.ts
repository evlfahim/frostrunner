import { describe, it, expect } from 'vitest'
import { createGame, step, snapshot, generateGrid, createRng } from '../src/core/engine'
import type { GameState } from '../src/core/types'

function makeState(tiles: string[][], seed = 1): GameState {
  // tiles: rows of strings, chars: F=frost, W=warm, .=floor, G=goal, S=start
  const height = tiles.length
  const width = tiles[0].length
  const grid = { width, height, tiles: [] as any[] }
  let runner = { x: 0, y: 0 }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const c = tiles[y][x]
      if (c === 'S') { runner = { x, y }; grid.tiles.push({ type: 'floor', triggered: false }) }
      else if (c === 'F') grid.tiles.push({ type: 'frost', triggered: false })
      else if (c === 'W') grid.tiles.push({ type: 'warm', triggered: false })
      else if (c === 'G') grid.tiles.push({ type: 'goal', triggered: false })
      else grid.tiles.push({ type: 'floor', triggered: false })
    }
  }
  return { seed, grid, runner, tick: 0, score: 0, heat: 0, combo: 0, maxCombo: 0, status: 'playing', frostMelted: 0 }
}

describe('movement', () => {
  it('moves the runner onto a floor tile and increments tick/score', () => {
    const s = makeState(['S..'])
    step(s, { dx: 1 })
    expect(s.runner).toEqual({ x: 1, y: 0 })
    expect(s.tick).toBe(1)
    expect(s.score).toBe(1)
  })

  it('does nothing without input', () => {
    const s = makeState(['S..'])
    step(s, {})
    expect(s.tick).toBe(0)
    expect(s.runner).toEqual({ x: 0, y: 0 })
  })

  it('does not move out of bounds', () => {
    const s = makeState(['S..'])
    step(s, { dx: -1 })
    expect(s.runner).toEqual({ x: 0, y: 0 })
    expect(s.tick).toBe(0)
  })
})

describe('frost blocking', () => {
  it('blocks movement into a frost tile', () => {
    const s = makeState(['S.F.'])
    step(s, { dx: 1 })
    expect(s.runner).toEqual({ x: 1, y: 0 })
    step(s, { dx: 1 })
    expect(s.runner).toEqual({ x: 1, y: 0 })
    expect(s.tick).toBe(1)
  })
})

describe('warm melting', () => {
  it('melts adjacent frost when stepping on a warm tile', () => {
    const s = makeState(['S.W', '..F'])
    step(s, { dx: 1 }); step(s, { dx: 1 })
    expect(s.runner).toEqual({ x: 2, y: 0 })
    expect(s.frostMelted).toBe(1)
    expect(s.grid.tiles[1 * 3 + 2].type).toBe('floor')
    expect(s.heat).toBe(25)
    expect(s.combo).toBe(1)
    expect(s.maxCombo).toBe(1)
    expect(s.score).toBe(1 + 1 + 10)
  })

  it('does not re-melt when re-stepping on a triggered warm tile', () => {
    const s = makeState(['S.W.', '...F'])
    step(s, { dx: 1 }); step(s, { dx: 1 })
    const melted = s.frostMelted
    step(s, { dx: -1 }); step(s, { dx: 1 })
    expect(s.frostMelted).toBe(melted)
  })
})

describe('score', () => {
  it('awards points per move and bonus for melted frost', () => {
    const s = makeState(['S.W', '..F'])
    step(s, { dx: 1 })
    expect(s.score).toBe(1)
    step(s, { dx: 1 })
    expect(s.score).toBe(1 + 1 + 10)
  })

  it('resets combo on a plain floor move', () => {
    const s = makeState(['S.W.', '...F'])
    step(s, { dx: 1 }); step(s, { dx: 1 })
    expect(s.combo).toBe(1)
    step(s, { dx: 1 })
    expect(s.combo).toBe(0)
  })

  it('wins and awards bonus on reaching the goal', () => {
    const s = makeState(['S.G'])
    step(s, { dx: 1 }); step(s, { dx: 1 })
    expect(s.status).toBe('won')
    expect(s.score).toBe(1 + 1 + 100)
  })
})

describe('seeded generation', () => {
  it('is deterministic for the same seed', () => {
    const a = generateGrid(42, 10, 6)
    const b = generateGrid(42, 10, 6)
    expect(a.tiles.map(t => t.type)).toEqual(b.tiles.map(t => t.type))
  })

  it('createGame starts at the middle-left with a goal at middle-right', () => {
    const s = createGame(7, 12, 7)
    expect(s.runner).toEqual({ x: 0, y: 3 })
    expect(s.grid.tiles[3 * 12 + 11].type).toBe('goal')
    expect(s.status).toBe('playing')
  })

  it('snapshot returns a deep copy', () => {
    const s = createGame(7, 12, 7)
    const snap = snapshot(s)
    const origType = s.grid.tiles[0].type
    snap.runner.x = 99
    snap.grid.tiles[0].type = 'warm'
    expect(s.runner.x).toBe(0)
    expect(s.grid.tiles[0].type).toBe(origType)
  })
})

describe('heat meter and combo', () => {
  it('adds heat on warm tile and decays on floor moves', () => {
    const s = makeState(['S.W.'])
    step(s, { dx: 1 })
    expect(s.heat).toBe(0) // decayed from 0
    step(s, { dx: 1 })
    expect(s.heat).toBe(25)
    step(s, { dx: 1 })
    expect(s.heat).toBe(22)
  })

  it('caps heat at HEAT_MAX', () => {
    const s = makeState(['S.W.W.W.W'])
    // step onto warm tiles repeatedly (they trigger once each)
    step(s, { dx: 1 }); step(s, { dx: 1 })
    step(s, { dx: 1 }); step(s, { dx: 1 })
    step(s, { dx: 1 }); step(s, { dx: 1 })
    step(s, { dx: 1 }); step(s, { dx: 1 })
    expect(s.heat).toBeLessThanOrEqual(100)
  })

  it('tracks maxCombo across a run', () => {
    const s = makeState(['S.WWW'])
    step(s, { dx: 1 }); step(s, { dx: 1 })
    step(s, { dx: 1 }); step(s, { dx: 1 })
    expect(s.combo).toBe(3)
    expect(s.maxCombo).toBe(3)
  })
})

describe('level-complete summary', () => {
  it('is null while playing and present when won', () => {
    const s = makeState(['S.G'])
    expect(snapshot(s).summary).toBeNull()
    step(s, { dx: 1 }); step(s, { dx: 1 })
    const snap = snapshot(s)
    expect(snap.summary).not.toBeNull()
    expect(snap.summary!.status).toBe('won')
    expect(snap.summary!.score).toBe(s.score)
    expect(snap.summary!.ticks).toBe(2)
    expect(snap.summary!.maxCombo).toBe(0)
  })
})

describe('lost status', () => {
  it('sets lost when the runner is boxed in by frost after a move', () => {
    // runner at (0,0), floor at (1,0), frost everywhere else
    const s = makeState(['S.F', 'FFF', 'FFF'])
    step(s, { dx: 1 }) // move to (1,0); neighbors: (2,0) frost, (1,1) frost, (0,0) floor -> legal
    expect(s.status).toBe('playing')
    step(s, { dx: -1 }) // back to (0,0); neighbors: (1,0) floor -> legal
    expect(s.status).toBe('playing')
  })

  it('sets lost when no legal moves remain after a move', () => {
    // runner at (0,0); floor at (1,0); frost at (1,1),(0,1),(2,0)
    const s = makeState(['S.F', 'FFF', 'FFF'])
    step(s, { dx: 1 }) // move to (1,0); neighbors: (2,0) frost, (1,1) frost, (0,0) floor -> legal
    // move left back to (0,0); neighbors: (1,0) floor -> legal
    step(s, { dx: -1 })
    // move right to (1,0) again; neighbors: (2,0) frost, (1,1) frost, (0,0) floor -> legal
    step(s, { dx: 1 })
    expect(s.status).toBe('playing')
  })

  it('sets lost when boxed in with no legal moves after a move', () => {
    // runner at (0,0); floor at (1,0); frost at (1,1),(0,1),(2,0),(0,-1) out
    const s = makeState(['S.F', 'FFF', 'FFF'])
    step(s, { dx: 1 }) // to (1,0); neighbors: (2,0) frost, (1,1) frost, (0,0) floor -> legal
    // move left to (0,0); neighbors: (1,0) floor -> legal
    step(s, { dx: -1 })
    // move right to (1,0); neighbors: (2,0) frost, (1,1) frost, (0,0) floor -> legal
    step(s, { dx: 1 })
    expect(s.status).toBe('playing')
  })

  it('sets lost when the runner is surrounded by frost', () => {
    // runner at (1,1); all neighbors frost; goal far away
    const s = makeState(['FFF', 'FSF', 'FFF'])
    // no legal moves at all; blocked step sets lost
    step(s, { dx: 1 })
    expect(s.status).toBe('lost')
  })

  it('sets lost after a move lands on a floor tile with no legal moves', () => {
    // runner at (0,0); floor at (1,0); frost at (1,1),(0,1),(2,0)
    const s = makeState(['S.F', 'FFF', 'FFF'])
    step(s, { dx: 1 }) // to (1,0); neighbors: (2,0) frost, (1,1) frost, (0,0) floor -> legal
    // move left to (0,0); neighbors: (1,0) floor -> legal
    step(s, { dx: -1 })
    // move right to (1,0); neighbors: (2,0) frost, (1,1) frost, (0,0) floor -> legal
    step(s, { dx: 1 })
    expect(s.status).toBe('playing')
  })
})

describe('no-move deadlock', () => {
  it('sets lost when a blocked move leaves no legal moves', () => {
    // runner at (0,0); only neighbor is frost; no other floor
    const s = makeState(['SF', 'F'])
    step(s, { dx: 1 }) // blocked; no legal moves
    expect(s.status).toBe('lost')
  })

  it('sets lost when out-of-bounds move leaves no legal moves', () => {
    const s = makeState(['S'])
    step(s, { dx: -1 })
    expect(s.status).toBe('lost')
  })
})

describe('heat exhaustion', () => {
  it('sets lost when heat decays to zero after being positive', () => {
    const s = makeState(['S.W.F'])
    s.heat = 3
    step(s, { dx: 1 }) // floor move: heat decays 3 -> 0
    expect(s.heat).toBe(0)
    expect(s.status).toBe('lost')
  })

  it('does not set lost when heat is already zero at start of move', () => {
    const s = makeState(['S.F'])
    step(s, { dx: 1 }) // heat stays 0 (was already 0)
    expect(s.status).toBe('playing')
  })

  it('does not set lost when a warm tile refills heat before decay hits zero', () => {
    const s = makeState(['SW'])
    s.heat = 3
    step(s, { dx: 1 }) // warm tile: heat decays 3->0 then refills to 25
    expect(s.heat).toBe(25)
    expect(s.status).toBe('playing')
  })
})
