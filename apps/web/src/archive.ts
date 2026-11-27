import catalog from '@history-world/archive/catalog.json'

export interface Entry {
  id: string
  title: string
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
