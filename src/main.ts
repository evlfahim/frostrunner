import './style.css'
import { GameUI } from './ui/game-ui'

const app = document.querySelector<HTMLDivElement>('#app')!
const ui = new GameUI(app, { seed: 7, width: 12, height: 7 })

// Expose for debugging
;(window as any).__frostrunner = ui
