// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { GameUI } from '../src/ui/game-ui'
import { createGame, step } from '../src/core/engine'

function forceLost(ui: GameUI) {
  const state = (ui as any).state
  state.heat = 1
  // step onto a floor tile so decay hits zero -> lost
  // find a legal move
  const dirs = [[1,0],[-1,0],[0,1],[0,-1]]
  for (const [dx,dy] of dirs) {
    const t = state.grid.tiles[(state.runner.y+dy)*state.grid.width + (state.runner.x+dx)]
    if (t && t.type !== 'frost') { step(state, { dx, dy }); return }
  }
}

describe('UI lost state', () => {
  let root: HTMLElement
  let ui: GameUI

  beforeEach(() => {
    root = document.createElement('div')
    document.body.appendChild(root)
    ui = new GameUI(root, { seed: 1, level: 1, storage: null })
  })
  afterEach(() => {
    ui?.destroy()
    root.remove()
  })

  it('renders lost status and overlay when heat exhausts', () => {
    forceLost(ui)
    ;(ui as any).render()
    const status = root.querySelector('#fr-status')!
    const overlay = root.querySelector('#fr-overlay') as HTMLElement
    expect(status.dataset.status).toBe('lost')
    expect(status.textContent).toContain('No path left')
    expect(overlay.hidden).toBe(false)
    expect(overlay.textContent).toContain('No path left')
    expect(overlay.textContent).toContain('Score')
    expect(overlay.querySelector('#fr-ov-restart')).toBeTruthy()
  })

  it('retry button restarts the game', () => {
    forceLost(ui)
    ;(ui as any).render()
    const retry = root.querySelector('#fr-ov-restart') as HTMLButtonElement
    retry.click()
    const overlay = root.querySelector('#fr-overlay') as HTMLElement
    expect(overlay.hidden).toBe(true)
    expect(root.querySelector('#fr-status')!.textContent).toBe('')
  })
})
