import './style.css'
import { GameUI } from './ui/game-ui'

const app = document.querySelector<HTMLDivElement>('#app')!
const ui = new GameUI(app, { seed: 7, level: 1 })

// Expose for debugging
;(window as any).__frostrunner = ui
