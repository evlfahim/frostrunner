import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const css = readFileSync('src/style.css', 'utf8')

describe('accessibility', () => {
  it('uses color-blind-safe Okabe-Ito palette', () => {
    expect(css).toContain('--frost: #56b4e9')
    expect(css).toContain('--warm: #e69f00')
    expect(css).toContain('--goal: #009e73')
  })
  it('supports reduced motion', () => {
    expect(css).toContain('prefers-reduced-motion: reduce')
  })
  it('gives frost and warm tiles non-color shape cues', () => {
    expect(css).toContain('repeating-linear-gradient')
    expect(css).toContain('radial-gradient')
  })
})
