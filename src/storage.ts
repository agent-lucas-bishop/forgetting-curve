export interface SessionResult {
  date: string
  words: string[]
  reinforced: string[]
  notReinforced: string[]
  immediateRecalled: string[]
  delayedRecalled: string[]
  immediateScore: number
  delayedScoreReinforced: number
  delayedScoreNotReinforced: number
  delayMinutes: number
}

const KEY = 'forgetting-curve-results'

export function saveResult(r: SessionResult) {
  const all = getResults()
  all.push(r)
  localStorage.setItem(KEY, JSON.stringify(all))
}

export function getResults(): SessionResult[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]')
  } catch { return [] }
}
