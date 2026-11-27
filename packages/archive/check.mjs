import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const catalog = JSON.parse(readFileSync(new URL('./catalog.json', import.meta.url)))
const nonempty = value => typeof value === 'string' && value.trim().length > 0
const index = (items, label) => {
  const ids = new Set()
  for (const item of items) {
    assert(nonempty(item.id) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id), `Ungültige ID in ${label}`)
    assert(!ids.has(item.id), `Doppelte ID in ${label}: ${item.id}`)
    assert(nonempty(item.title), `Fehlender Titel: ${item.id}`)
    ids.add(item.id)
  }
  return ids
}

assert.equal(catalog.schemaVersion, 1)
const scenes = index(catalog.scenes, 'Szenen')
const exhibits = index(catalog.exhibits, 'Exponate')
index(catalog.entries, 'Einträge')
for (const scene of catalog.scenes) {
  assert(['available', 'planned'].includes(scene.status), scene.id)
}
for (const exhibit of catalog.exhibits) {
  assert(scenes.has(exhibit.sceneId) && nonempty(exhibit.description), exhibit.id)
}
for (const entry of catalog.entries) {
  if (entry.publishedAt !== undefined) {
    assert(typeof entry.publishedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry.publishedAt), entry.id)
    const date = new Date(entry.publishedAt + 'T00:00:00Z')
    assert(!Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === entry.publishedAt, entry.id)
  }
  for (const field of ['question', 'answer', 'place', 'period', 'uncertainty']) {
    assert(nonempty(entry[field]), `${entry.id}: ${field} fehlt`)
  }
  assert(Array.isArray(entry.sources) && entry.sources.length > 0, `${entry.id}: Quellen fehlen`)
  for (const source of entry.sources) {
    assert(nonempty(source.title) && nonempty(source.locator), entry.id)
    if (source.url !== undefined) assert(['https:', 'http:'].includes(new URL(source.url).protocol), entry.id)
  }
  for (const sceneId of entry.sceneIds) assert(scenes.has(sceneId), `${entry.id}: unbekannte Szene`)
  for (const exhibitId of entry.exhibitIds) assert(exhibits.has(exhibitId), `${entry.id}: unbekanntes Exponat`)
}
console.log(`Archivschema v1 geprüft: ${catalog.entries.length} historische Einträge.`)
