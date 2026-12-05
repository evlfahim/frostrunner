import { step, snapshot } from '../core/engine'
import { createLevelGame } from '../core/levels'
import { loadBestRun, saveBestRun, type BestRun } from '../core/persistence'
import type { GameState, GameSnapshot, StepInput } from '../core/types'
import type { StorageLike } from '../core/persistence'

export interface GameUIOptions {
  seed?: number
  level?: number
  storage?: StorageLike | null
}

/** DOM renderer for the FrostRunner core. Framework-free. */
export class GameUI {
  private state: GameState
  private root: HTMLElement
  private gridEl!: HTMLElement
  private hudEl!: HTMLElement
  private dpadEl!: HTMLElement
  private statusEl!: HTMLElement
  private onKeyDown = (e: KeyboardEvent) => this.handleKey(e)
  private seed: number
  private level: number
  private storage: StorageLike | null
  private best: BestRun | null
  private savedThisRun = false

  constructor(root: HTMLElement, opts: GameUIOptions = {}) {
    this.root = root
    this.seed = opts.seed ?? 1
    this.level = opts.level ?? 1
    this.storage = opts.storage === undefined ? (typeof localStorage !== 'undefined' ? localStorage : null) : opts.storage
    this.best = loadBestRun(this.storage)
    this.state = createLevelGame(this.seed, this.level)
    this.build()
    this.render()
    window.addEventListener('keydown', this.onKeyDown)
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown)
  }

  restart() {
    this.state = createLevelGame(this.seed, this.level)
    this.savedThisRun = false
    this.render()
  }

  nextLevel() {
    this.level += 1
    this.state = createLevelGame(this.seed, this.level)
    this.savedThisRun = false
    this.render()
  }

  private maybeSaveBest() {
    if (this.savedThisRun) return
    if (this.state.status !== 'won') return
    this.savedThisRun = true
    this.best = saveBestRun(this.storage, {
      score: this.state.score,
      ticks: this.state.tick,
      level: this.level,
      seed: this.seed,
      date: new Date().toISOString(),
    })
  }

  private handleKey(e: KeyboardEvent) {
    const map: Record<string, StepInput> = {
      ArrowUp: { dy: -1 }, w: { dy: -1 }, W: { dy: -1 },
      ArrowDown: { dy: 1 }, s: { dy: 1 }, S: { dy: 1 },
      ArrowLeft: { dx: -1 }, a: { dx: -1 }, A: { dx: -1 },
      ArrowRight: { dx: 1 }, d: { dx: 1 }, D: { dx: 1 },
    }
    const input = map[e.key]
    if (!input) return
    e.preventDefault()
    this.move(input)
  }

  private move(input: StepInput) {
    step(this.state, input)
    this.maybeSaveBest()
    this.render()
  }

  private render() {
    const snap = snapshot(this.state)
    this.renderHud(snap)
    this.renderGrid(snap)
    this.renderStatus(snap)
  }

  private renderHud(snap: GameSnapshot) {
    const heatPct = Math.round((snap.heat / snap.heatMax) * 100)
    this.hudEl.innerHTML = `
      <div class="hud-item"><span class="hud-label">Score</span><span class="hud-value">${snap.score}</span></div>
      <div class="hud-item"><span class="hud-label">Combo</span><span class="hud-value">x${snap.combo}</span></div>
      <div class="hud-item"><span class="hud-label">Ticks</span><span class="hud-value">${snap.tick}</span></div>
      <div class="hud-item"><span class="hud-label">Level</span><span class="hud-value">${this.level}</span></div>
      <div class="hud-item"><span class="hud-label">Best</span><span class="hud-value">${this.best?.score ?? 0}</span></div>
      <div class="hud-item heat-item">
        <span class="hud-label">Heat</span>
        <div class="heat-bar" role="meter" aria-valuemin="0" aria-valuemax="${snap.heatMax}" aria-valuenow="${snap.heat}" aria-label="Heat">
          <div class="heat-fill" style="width:${heatPct}%"></div>
        </div>
      </div>
    `
  }

  private renderGrid(snap: GameSnapshot) {
    const { grid, runner } = snap
    const cells: string[] = []
    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        const t = grid.tiles[y * grid.width + x]
        const isRunner = runner.x === x && runner.y === y
        const cls = ['tile', `tile-${t.type}`]
        if (t.triggered) cls.push('triggered')
        if (isRunner) cls.push('runner')
        cells.push(`<div class="${cls.join(' ')}" data-x="${x}" data-y="${y}">${isRunner ? '<span class="runner-dot" aria-hidden="true"></span>' : ''}</div>`)
      }
    }
    this.gridEl.style.gridTemplateColumns = `repeat(${grid.width}, 1fr)`
    this.gridEl.innerHTML = cells.join('')
  }

  private renderStatus(snap: GameSnapshot) {
    if (snap.status === 'won') {
      this.statusEl.textContent = `Level ${this.level} complete! Score ${snap.score}`
      this.statusEl.dataset.status = 'won'
    } else {
      this.statusEl.textContent = ''
      delete this.statusEl.dataset.status
    }
  }

  private build() {
    this.root.innerHTML = `
      <div class="game-shell">
        <header class="game-header">
          <h1>FrostRunner</h1>
          <button class="btn" id="fr-next" type="button">Next level</button>
          <button class="btn" id="fr-restart" type="button">Restart</button>
        </header>
        <div class="hud" id="fr-hud"></div>
        <div class="grid" id="fr-grid" role="grid" aria-label="Game grid"></div>
        <div class="status" id="fr-status" role="status" aria-live="polite"></div>
        <div class="dpad" id="fr-dpad">
          <button class="dpad-btn up" data-dx="0" data-dy="-1" type="button" aria-label="Move up">▲</button>
          <button class="dpad-btn left" data-dx="-1" data-dy="0" type="button" aria-label="Move left">◀</button>
          <button class="dpad-btn right" data-dx="1" data-dy="0" type="button" aria-label="Move right">▶</button>
          <button class="dpad-btn down" data-dx="0" data-dy="1" type="button" aria-label="Move down">▼</button>
        </div>
        <p class="hint">Arrow keys / WASD to move · warm tiles melt frost</p>
      </div>
    `
    this.hudEl = this.root.querySelector('#fr-hud')!
    this.gridEl = this.root.querySelector('#fr-grid')!
    this.statusEl = this.root.querySelector('#fr-status')!
    this.dpadEl = this.root.querySelector('#fr-dpad')!
    this.root.querySelector('#fr-restart')!.addEventListener('click', () => this.restart())
    this.root.querySelector('#fr-next')!.addEventListener('click', () => this.nextLevel())
    this.dpadEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest('.dpad-btn') as HTMLElement | null
      if (!btn) return
      this.move({ dx: Number(btn.dataset.dx), dy: Number(btn.dataset.dy) })
    })
  }
}
