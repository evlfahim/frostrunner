import { describe, it, expect } from 'vitest'
import { createGame, step, input, snapshot, generateLevel, createLevelGame, loadBestRun, saveBestRun } from '../src/core'

describe('plugin entry point', () => {
  it('exposes createGame/step/input/snapshot', () => {
    const state = createGame(7, 12, 7)
    expect(state.status).toBe('playing')
    step(state, input(1, 0))
    const snap = snapshot(state)
    expect(snap.tick).toBe(1)
    expect(snap.runner.x).toBe(1)
  })

  it('input() builds a StepInput', () => {
    expect(input(1, -1)).toEqual({ dx: 1, dy: -1 })
    expect(input()).toEqual({ dx: 0, dy: 0 })
  })

  it('re-exports levels and persistence', () => {
    const spec = generateLevel(3, 2)
    expect(spec.level).toBe(2)
    const g = createLevelGame(3, 2)
    expect(g.grid.width).toBe(spec.width)
    const store = new Map<string, string>()
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }
    saveBestRun(storage, { score: 10, ticks: 5, level: 1, seed: 3, date: '2026-01-01' })
    expect(loadBestRun(storage)?.score).toBe(10)
  })
})
