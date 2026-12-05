/** Framework-free best-run persistence with injectable storage. */

export interface BestRun {
  score: number
  ticks: number
  level: number
  seed: number
  date: string
}

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

export const BEST_RUN_KEY = 'frostrunner.bestRun'

export function loadBestRun(storage: StorageLike | null | undefined): BestRun | null {
  if (!storage) return null
  try {
    const raw = storage.getItem(BEST_RUN_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (typeof parsed?.score !== 'number') return null
    return {
      score: parsed.score,
      ticks: typeof parsed.ticks === 'number' ? parsed.ticks : 0,
      level: typeof parsed.level === 'number' ? parsed.level : 1,
      seed: typeof parsed.seed === 'number' ? parsed.seed : 0,
      date: typeof parsed.date === 'string' ? parsed.date : '',
    }
  } catch {
    return null
  }
}

export function saveBestRun(storage: StorageLike | null | undefined, run: BestRun): BestRun {
  const prev = loadBestRun(storage)
  if (prev && prev.score >= run.score) return prev
  const best = { ...run }
  try {
    storage?.setItem(BEST_RUN_KEY, JSON.stringify(best))
  } catch {
    // storage unavailable (private mode, quota) — best-run is best-effort
  }
  return best
}
