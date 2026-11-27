import catalog from '@history-world/archive/catalog.json'

export interface Entry {
  id: string
  title: string
  publishedAt?: string
  question: string
  answer: string
  place: string
  period: string
  uncertainty: string
  sources: { title: string; locator: string; url?: string }[]
  sceneIds: string[]
  exhibitIds: string[]
}

export const { exhibits, scenes } = catalog
export const entries: Entry[] = catalog.entries
export type Exhibit = typeof exhibits[number]

const viewKey = 'history-world:entry-views'

export function readViewCounts(): Record<string, number> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(viewKey) ?? '{}')
    return Object.fromEntries(Object.entries(stored ?? {}).filter(([, count]) => Number.isSafeInteger(count) && count > 0))
  } catch {
    return {}
  }
}

export function saveViewCounts(counts: Record<string, number>) {
  try {
    localStorage.setItem(viewKey, JSON.stringify(counts))
  } catch {
    // Reading remains available when the browser blocks storage.
  }
}
