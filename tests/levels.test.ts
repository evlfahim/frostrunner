import { describe, it, expect } from 'vitest'
import { generateLevel, createLevelGame } from '../src/core/levels'
import { loadBestRun, saveBestRun, BEST_RUN_KEY } from '../src/core/persistence'

function memStorage() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => { m.set(k, v) },
    _map: m,
  }
}

describe('procedural levels', () => {
  it('is deterministic for the same seed and level', () => {
    const a = generateLevel(7, 3)
    const b = generateLevel(7, 3)
    expect(a.seed).toBe(b.seed)
    expect(a.width).toBe(b.width)
    expect(a.height).toBe(b.height)
    expect(a.grid.tiles.map(t => t.type)).toEqual(b.grid.tiles.map(t => t.type))
  })

  it('differs across levels', () => {
    const a = generateLevel(7, 1)
    const b = generateLevel(7, 2)
    expect(a.seed).not.toBe(b.seed)
  })

  it('grows with level', () => {
    const l1 = generateLevel(7, 1)
    const l5 = generateLevel(7, 5)
    expect(l5.width + l5.height).toBeGreaterThanOrEqual(l1.width + l1.height)
  })

  it('createLevelGame returns a playing state with runner at start', () => {
    const s = createLevelGame(7, 1)
    expect(s.status).toBe('playing')
    expect(s.runner.x).toBe(0)
    expect(s.tick).toBe(0)
    expect(s.grid.width).toBe(generateLevel(7, 1).width)
  })
})

describe('best-run persistence', () => {
  it('returns null when empty', () => {
    expect(loadBestRun(memStorage())).toBeNull()
  })

  it('saves and loads a best run', () => {
    const st = memStorage()
    saveBestRun(st, { score: 50, ticks: 10, level: 1, seed: 7, date: '2026-01-01' })
    const best = loadBestRun(st)
    expect(best?.score).toBe(50)
    expect(best?.level).toBe(1)
  })

  it('keeps the higher score', () => {
    const st = memStorage()
    saveBestRun(st, { score: 100, ticks: 10, level: 1, seed: 7, date: '2026-01-01' })
    saveBestRun(st, { score: 40, ticks: 5, level: 1, seed: 7, date: '2026-01-02' })
    expect(loadBestRun(st)?.score).toBe(100)
  })

  it('replaces a lower score', () => {
    const st = memStorage()
    saveBestRun(st, { score: 40, ticks: 5, level: 1, seed: 7, date: '2026-01-01' })
    saveBestRun(st, { score: 90, ticks: 8, level: 2, seed: 7, date: '2026-01-02' })
    expect(loadBestRun(st)?.score).toBe(90)
  })

  it('handles corrupt data gracefully', () => {
    const st = memStorage()
    st.setItem(BEST_RUN_KEY, 'not json')
    expect(loadBestRun(st)).toBeNull()
  })

  it('handles null storage', () => {
    expect(loadBestRun(null)).toBeNull()
    expect(saveBestRun(null, { score: 1, ticks: 1, level: 1, seed: 1, date: '' }).score).toBe(1)
  })
})

describe('solvability', () => {
  it('generates solvable levels for levels 1-20 (seed 7)', { timeout: 120000 }, async () => {
    const { generateLevel, isSolvable } = await import('../src/core/levels')
    for (let lvl = 1; lvl <= 20; lvl++) {
      const spec = generateLevel(7, lvl)
      const mid = Math.floor(spec.height / 2)
      expect(spec.grid.tiles[mid * spec.width].type).not.toBe('frost')
      expect(isSolvable(spec.grid, 0, mid)).toBe(true)
      const { isGoalReachableStatic } = await import('../src/core/levels')
      expect(isGoalReachableStatic(spec.grid, 0, mid)).toBe(true)
    }
  })
})
