<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'
import { entries, exhibits, scenes, readViewCounts, saveViewCounts, type Entry, type Exhibit } from './archive'
import { shelves, type Shelf } from './shelves'
import { createRoom } from './room'

const stage = ref<HTMLElement>()
const host = ref<HTMLElement>()
const bookPage = ref(0)
const enterButton = ref<HTMLButtonElement>()
const exhibitDialog = ref<HTMLDialogElement>()
const sceneExit = ref<HTMLButtonElement>()
const shelfSelection = ref<HTMLElement>()
const active = ref(false)
const visited = ref(false)
const roomError = ref('')
const ready = ref(false)
const touch = ref(false)
const expanded = ref(false)
const target = ref<string | null>(null)
const selected = ref<Exhibit | Shelf>()
const shelfIndex = ref(0)
const reading = ref<Entry>()
const entryPage = ref(0)
const viewCounts = ref(readViewCounts())
const sceneViews = import.meta.glob<{ default: Component }>('./scenes/*.vue')
const sceneDetails = computed(() => scenes.find(scene => scene.id === immersiveScene.value))
const immersiveScene = ref<string>()

const aimedAt = computed(() => target.value?.startsWith('shelf-')
  ? shelves.find(shelf => 'shelf-' + shelf.id === target.value)
  : exhibits.find(exhibit => exhibit.id === target.value))
const shelf = computed(() => selected.value && 'side' in selected.value ? selected.value : undefined)
const related = computed(() => entries.filter(entry => selected.value && entry.exhibitIds.includes(selected.value.id)))
const book = computed(() => selected.value?.id === 'catalog-book')
const lastPage = computed(() => 1 + related.value.length)
const works = computed(() => {
  const byTitle = (a: Entry, b: Entry) => a.title.localeCompare(b.title, 'de')
  switch (shelf.value?.id) {
    case 'recent':
      return [...entries].reverse().sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
    case 'popular':
      return entries.filter(entry => viewCounts.value[entry.id] > 0)
        .sort((a, b) => viewCounts.value[b.id] - viewCounts.value[a.id] || byTitle(a, b))
    case 'topics':
      return [...entries].sort(byTitle)
    case 'places':
      return [...entries].sort((a, b) => a.place.localeCompare(b.place, 'de') || byTitle(a, b))
    case 'scenes':
      return entries.filter(entry => entry.sceneIds.some(id => id !== 'archive-room')).sort(byTitle)
    case 'online-sources':
      return entries.filter(entry => entry.sources.some(source => source.url)).sort(byTitle)
    case 'long-reads':
      return entries.filter(entry => answerPages(entry).length > 1).sort(byTitle)
    case 'planned':
      return entries.filter(entry => scenes.some(scene => scene.status === 'planned' && entry.sceneIds.includes(scene.id))).sort(byTitle)
    case 'periods':
      return [...entries].sort((a, b) => a.period.localeCompare(b.period, 'de', { numeric: true }) || byTitle(a, b))
    case 'sources':
      return [...entries].sort((a, b) => (a.sources[0]?.title ?? '').localeCompare(b.sources[0]?.title ?? '', 'de') || byTitle(a, b))
    case 'questions':
      return [...entries].sort((a, b) => a.question.localeCompare(b.question, 'de') || byTitle(a, b))
    case 'uncertainties':
      return [...entries].sort(byTitle)
    case 'available':
      return entries.filter(entry => entry.sceneIds.some(canEnterScene)).sort(byTitle)
    case 'catalog':
      return entries.filter(entry => entry.exhibitIds.includes('catalog-book')).sort(byTitle)
    default:
      return []
  }
})
const linkedScenes = computed(() => scenes.filter(scene =>
  scene.id !== 'archive-room' && reading.value?.sceneIds.includes(scene.id)))
const immersion = computed(() => {
  const load = sceneViews['./scenes/' + immersiveScene.value + '.vue']
  return load ? defineAsyncComponent(load) : undefined
})
function answerPages(entry: Entry) {
  return entry.answer.split(/\n\s*\n/).filter(Boolean)
}
const paragraphs = computed(() => reading.value ? answerPages(reading.value) : [])
const entryPageCount = computed(() => Math.max(1, paragraphs.value.length) + 1)
const movement = [
  { key: 'KeyW', label: 'Vorwärts', icon: '↑' },
  { key: 'KeyA', label: 'Nach links', icon: '←' },
  { key: 'KeyS', label: 'Rückwärts', icon: '↓' },
  { key: 'KeyD', label: 'Nach rechts', icon: '→' },
]
let room: ReturnType<typeof createRoom> | undefined
let previousFocus: HTMLElement | null = null
let nativeFullscreen = false
const heldPointers = new Map<number, string>()
let drag: { id: number; x: number; y: number; distance: number } | null = null
const coarse = window.matchMedia('(pointer: coarse)')

watch(bookPage, page => room?.setBookPage(page))

function turnPage(offset: number) {
  if (reading.value) {
    entryPage.value = Math.min(entryPageCount.value - 1, Math.max(0, entryPage.value + offset))
  } else if (book.value) {
    bookPage.value = Math.min(lastPage.value, Math.max(0, bookPage.value + offset))
  }
}

async function readEntry(entry: Entry) {
  reading.value = entry
  entryPage.value = shelf.value?.id === 'sources' || shelf.value?.id === 'uncertainties' ? entryPageCount.value - 1 : 0
  viewCounts.value = { ...viewCounts.value, [entry.id]: (viewCounts.value[entry.id] ?? 0) + 1 }
  saveViewCounts(viewCounts.value)
  await nextTick()
  exhibitDialog.value?.focus()
}

async function backToCollection() {
  const id = reading.value?.id
  reading.value = undefined
  if (shelf.value && id) shelfIndex.value = Math.max(0, works.value.findIndex(entry => entry.id === id))
  await nextTick()
  if (shelfSelection.value) shelfSelection.value.focus()
  else exhibitDialog.value?.focus()
}

function canEnterScene(id: string) {
  return id !== 'archive-room' && scenes.some(scene => scene.id === id && scene.status === 'available') &&
    !!sceneViews['./scenes/' + id + '.vue']
}

async function enterScene(id: string) {
  if (!canEnterScene(id)) return
  immersiveScene.value = id
  exhibitDialog.value?.close()
  await nextTick()
  sceneExit.value?.focus()
}

async function returnFromScene() {
  if (!immersiveScene.value) return
  immersiveScene.value = undefined
  await nextTick()
  exhibitDialog.value?.showModal()
}

async function inspect(id: string) {
  const item = id.startsWith('shelf-')
    ? shelves.find(candidate => 'shelf-' + candidate.id === id)
    : exhibits.find(candidate => candidate.id === id)
  if (!item) return
  previousFocus = !active.value && document.activeElement instanceof HTMLElement ? document.activeElement : null
  selected.value = item
  reading.value = undefined
  bookPage.value = 0
  shelfIndex.value = 0
  clearMovement()
  room?.holdView()
  if (room) {
    if (!expanded.value) stage.value?.scrollIntoView({ block: 'center' })
    room.focus(id)
  }
  await nextTick()
  if (exhibitDialog.value && !exhibitDialog.value.open) exhibitDialog.value.showModal()
  shelfSelection.value?.focus()
}

async function restoreFocus() {
  if (immersiveScene.value || exhibitDialog.value?.open || !selected.value) return
  selected.value = undefined
  reading.value = undefined
  room?.restoreView()
  await nextTick()
  const focus = active.value ? host.value : previousFocus ?? enterButton.value
  previousFocus = null
  focus?.focus({ preventScroll: true })
}

function selectShelf(offset: number) {
  if (!works.value.length) return
  shelfIndex.value = Math.min(works.value.length - 1, Math.max(0, shelfIndex.value + offset))
  const options = exhibitDialog.value?.querySelectorAll<HTMLElement>('.shelf-work')
  options?.[shelfIndex.value]?.scrollIntoView({ block: 'nearest' })
}

function readerKey(event: KeyboardEvent) {
  const reverse = event.key === 'ArrowUp' || event.key === 'ArrowLeft'
  const forward = event.key === 'ArrowDown' || event.key === 'ArrowRight'
  if (reverse || forward) {
    event.preventDefault()
    if (shelf.value && !reading.value) {
      selectShelf(reverse ? -1 : 1)
      shelfSelection.value?.focus({ preventScroll: true })
    } else turnPage(reverse ? -1 : 1)
  }
  if (event.key === 'Enter' && !(event.target instanceof HTMLButtonElement) &&
      !(event.target instanceof HTMLAnchorElement) && shelf.value && !reading.value && works.value[shelfIndex.value]) {
    event.preventDefault()
    readEntry(works.value[shelfIndex.value])
  }
}

function enter(forceTouch = false) {
  roomError.value = ''
  touch.value = forceTouch || coarse.matches
  room?.enter(touch.value)
}

function syncFullscreen() {
  if (document.fullscreenElement === stage.value) {
    nativeFullscreen = true
  } else if (nativeFullscreen) {
    nativeFullscreen = false
    expanded.value = false
    room?.pause()
  }
}

async function toggleFullscreen() {
  if (expanded.value) {
    expanded.value = false
    if (document.fullscreenElement === stage.value) await document.exitFullscreen()
    return
  }
  expanded.value = true
  if (stage.value?.requestFullscreen && document.fullscreenEnabled) {
    try { await stage.value.requestFullscreen() } catch { /* keep the viewport-sized fallback */ }
  }
}

function fallbackKeys(event: KeyboardEvent) {
  if (immersiveScene.value && (event.code === 'KeyR' || (event.key === 'Escape' && !document.pointerLockElement))) {
    event.preventDefault()
    returnFromScene()
    return
  }
  if (event.key === 'Escape' && !event.defaultPrevented && expanded.value && !document.fullscreenElement &&
      !selected.value && !active.value) {
    expanded.value = false
  }
}

function startLook(event: PointerEvent) {
  if (!active.value || selected.value || document.pointerLockElement || drag || event.button !== 0) return
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0 }
  const element = event.target as HTMLElement
  element.setPointerCapture(event.pointerId)
}

function moveLook(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return
  const dx = event.clientX - drag.x
  const dy = event.clientY - drag.y
  drag.distance += Math.hypot(dx, dy)
  drag.x = event.clientX
  drag.y = event.clientY
  room?.look(dx, dy)
}

function endLook(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return
  if (touch.value && event.type === 'pointerup' && drag.distance < 9) room?.inspect()
  drag = null
}

function holdMovement(event: PointerEvent, key: string) {
  const button = event.currentTarget as HTMLButtonElement
  button.setPointerCapture(event.pointerId)
  heldPointers.set(event.pointerId, key)
  room?.setMovement(key, true)
}

function releaseMovement(event: PointerEvent) {
  const key = heldPointers.get(event.pointerId)
  heldPointers.delete(event.pointerId)
  if (key && !Array.from(heldPointers.values()).includes(key)) room?.setMovement(key, false)
}

function clearMovement() {
  for (const key of heldPointers.values()) room?.setMovement(key, false)
  heldPointers.clear()
  drag = null
}

onMounted(() => {
  touch.value = coarse.matches
  document.addEventListener('fullscreenchange', syncFullscreen)
  window.addEventListener('keydown', fallbackKeys)
  window.addEventListener('blur', clearMovement)
  window.addEventListener('pointerup', releaseMovement)
  window.addEventListener('pointercancel', releaseMovement)
  document.addEventListener('visibilitychange', clearMovement)
  if (!host.value) return
  try {
    room = createRoom(host.value, {
      active(value) {
        active.value = value
        if (!value) clearMovement()
        if (value) visited.value = true
        if (!value && !selected.value) nextTick(() => enterButton.value?.focus({ preventScroll: true }))
      },
      target: value => { target.value = value },
      inspect,
      error: () => {
        roomError.value = 'Die Maussteuerung ist gerade nicht verfügbar. Du kannst die Touch-Steuerung oder die Exponatkarten verwenden.'
      },
    })
    ready.value = true
  } catch {
    roomError.value = 'Der 3D-Raum konnte auf diesem Gerät nicht geladen werden. Die Exponatkarten und die Wissensübersicht bleiben verfügbar.'
  }
})
onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', syncFullscreen)
  window.removeEventListener('keydown', fallbackKeys)
  window.removeEventListener('blur', clearMovement)
  window.removeEventListener('pointerup', releaseMovement)
  window.removeEventListener('pointercancel', releaseMovement)
  document.removeEventListener('visibilitychange', clearMovement)
  room?.dispose()
})
</script>

<template>
  <header class="site-header">
    <a class="wordmark" href="#start">History World</a>
    <a href="#wissen">Wissensübersicht</a>
  </header>
  <main id="start">
    <section ref="stage" class="room" :class="{ expanded, 'touch-active': touch && active }" aria-labelledby="room-title">
      <div ref="host" class="room-canvas" tabindex="-1" @pointerdown="startLook" @pointermove="moveLook"
        @pointerup="endLook" @pointercancel="endLook" @lostpointercapture="endLook"></div>
      <div v-if="!active && !selected" class="room-intro">
        <h1 id="room-title">Die Archivhalle</h1>
        <p>Folge dem Mittelgang zu den Exponaten oder nimm die Treppe rechts ins Obergeschoss.</p>
        <button v-if="ready" ref="enterButton" class="primary" @click="enter()">
          {{ visited ? 'Raum fortsetzen' : 'Raum betreten' }}
        </button>
        <button v-if="ready" class="room-button" @click="toggleFullscreen">
          {{ expanded ? 'Vollbild verlassen' : 'Vollbild' }}
        </button>
        <button v-if="ready && roomError && !touch" class="room-button" @click="enter(true)">Touch-Steuerung</button>
        <p v-if="roomError" role="status">{{ roomError }}</p>
      </div>
      <h1 v-else id="room-title" class="sr-only">Die Archivhalle</h1>
      <div v-if="active" class="aim" :class="{ 'has-target': aimedAt }" aria-hidden="true">+</div>
      <div v-if="active && aimedAt" class="target" role="status">{{ aimedAt.title }}{{ touch ? '' : ' · E oder Klick' }}</div>
      <div v-if="active && touch && !selected" class="touch-ui" @contextmenu.prevent @selectstart.prevent>
        <div class="touch-pad" aria-label="Bewegen">
          <button v-for="direction in movement" :key="direction.key" type="button" :aria-label="direction.label"
            @pointerdown.prevent="holdMovement($event, direction.key)"
            @pointerup="releaseMovement" @pointercancel="releaseMovement"
            @lostpointercapture="releaseMovement">{{ direction.icon }}</button>
        </div>
        <button class="room-button touch-pause" @click="room?.pause()">Pause</button>
        <button class="primary touch-inspect" :disabled="!aimedAt" @click="room?.inspect()">Untersuchen</button>
      </div>
      <section v-if="immersion" class="scene-view" aria-label="Historischer Schauplatz">
        <button ref="sceneExit" class="primary scene-return" @click="returnFromScene">Zur Archivhalle</button>
        <component :is="immersion" :setting="sceneDetails?.setting ?? ''" :setting-note="sceneDetails?.settingNote ?? ''" :context="sceneDetails?.context ?? ''" />
      </section>

      <dialog ref="exhibitDialog" :class="{ 'exhibit-focus': ready }" aria-labelledby="exhibit-title"
        @close="restoreFocus" @keydown="readerKey">
        <template v-if="selected">
          <h2 id="exhibit-title">{{ reading?.title ?? selected.title }}</h2>
          <template v-if="reading">
            <section class="book-spread reading-page" aria-live="polite">
              <p class="metadata">{{ reading.place }} · {{ reading.period }}</p>
              <template v-if="entryPage < entryPageCount - 1">
                <h3>{{ reading.question }}</h3>
                <p>{{ paragraphs[entryPage] ?? reading.answer }}</p>
              </template>
              <template v-else>
                <h3>Quellen und Einordnung</h3>
                <p>{{ reading.uncertainty }}</p>
                <ul>
                  <li v-for="(source, index) in reading.sources" :key="index">
                    <a v-if="source.url" :href="source.url" target="_blank" rel="noopener">{{ source.title }}</a>
                    <span v-else>{{ source.title }}</span> · {{ source.locator }}
                  </li>
                </ul>
              </template>
            </section>
            <nav class="book-nav" aria-label="Buch blättern">
              <button :disabled="entryPage === 0" @click="turnPage(-1)">Zurück</button>
              <span>{{ entryPage + 1 }} / {{ entryPageCount }}</span>
              <button :disabled="entryPage === entryPageCount - 1" @click="turnPage(1)">Weiter</button>
            </nav>
            <ul v-if="linkedScenes.length" class="scene-links">
              <li v-for="scene in linkedScenes" :key="scene.id">
                <button v-if="canEnterScene(scene.id)" class="primary" @click="enterScene(scene.id)">Eintauchen · {{ scene.title }}</button>
                <span v-else>{{ scene.title }} · in Vorbereitung</span>
              </li>
            </ul>
          </template>
          <template v-else-if="shelf">
            <p>{{ shelf.description }}</p>
            <p v-if="!works.length" class="book-spread">
              {{ shelf.id === 'popular' ? 'Auf diesem Gerät wurde noch kein Werk geöffnet.' : 'Hier steht noch kein passender Eintrag.' }}
            </p>
            <template v-else>
              <p class="shelf-help">Mit den Pfeiltasten auswählen und mit Enter öffnen.</p>
              <ol ref="shelfSelection" class="shelf-works" tabindex="-1" aria-label="Werke im Regal">
                <li v-for="(entry, index) in works" :key="entry.id">
                  <button class="shelf-work" :aria-current="shelfIndex === index ? 'true' : undefined"
                    @focus="shelfIndex = index" @click="readEntry(entry)">
                    <strong>{{ entry.title }}</strong><span>{{ entry.place }} · {{ entry.period }}</span>
                  </button>
                </li>
              </ol>
              <nav class="book-nav" aria-label="Werke auswählen">
                <button :disabled="shelfIndex === 0" @click="selectShelf(-1)">Zurück</button>
                <button @click="readEntry(works[shelfIndex]!)">Öffnen</button>
                <button :disabled="shelfIndex >= works.length - 1" @click="selectShelf(1)">Weiter</button>
              </nav>
            </template>
          </template>
          <template v-else-if="book">
            <section class="book-spread" :class="{ 'book-cover': bookPage === 0 }" aria-live="polite">
              <template v-if="bookPage === 0">
                <h3>Katalog der Sammlung</h3>
                <p>{{ selected.description }}</p>
              </template>
              <template v-else-if="bookPage === 1">
                <h3>Inhaltsverzeichnis</h3>
                <p v-if="!related.length">Die Sammlung wartet auf ihren ersten historischen Eintrag.</p>
                <ol v-else>
                  <li v-for="entry in related" :key="entry.id">
                    <button class="page-link" @click="readEntry(entry)">{{ entry.title }}</button>
                  </li>
                </ol>
              </template>
              <template v-else>
                <h3>{{ related[bookPage - 2]?.title }}</h3>
                <button v-if="related[bookPage - 2]" class="page-link" @click="readEntry(related[bookPage - 2]!)">Eintrag öffnen</button>
              </template>
            </section>
            <nav class="book-nav" aria-label="Archivbuch blättern">
              <button :disabled="bookPage === 0" @click="turnPage(-1)">Zurück</button>
              <span>{{ bookPage + 1 }} / {{ lastPage + 1 }}</span>
              <button :disabled="bookPage === lastPage" @click="turnPage(1)">{{ bookPage === 0 ? 'Aufschlagen' : 'Weiter' }}</button>
            </nav>
          </template>
          <template v-else>
            <p>{{ selected.description }}</p>
            <div v-if="ready && selected.id === 'orientation-globe'" class="dialog-actions">
              <button @click="room?.rotateGlobe(-1)">Nach links drehen</button>
              <button @click="room?.rotateGlobe(1)">Nach rechts drehen</button>
            </div>
            <ul v-if="related.length">
              <li v-for="entry in related" :key="entry.id">
                <button class="page-link" @click="readEntry(entry)">{{ entry.title }}</button>
              </li>
            </ul>
          </template>
          <div class="dialog-actions">
            <button v-if="reading" class="room-button" @click="backToCollection">Zur Sammlung</button>
            <form method="dialog"><button class="primary" @click="room?.reclaimMouse()">Schließen</button></form>
          </div>
        </template>
      </dialog>
    </section>

    <p v-if="touch" class="controls">Halte die Pfeiltasten zum Gehen gedrückt und wische über die Halle, um dich umzusehen.</p>
    <div v-else class="controls"><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> oder Pfeiltasten zum Gehen
      <span>Maus zum Umsehen</span> <span><kbd>E</kbd> oder Klick zum Untersuchen</span> <span><kbd>Esc</kbd> zum Pausieren</span>
    </div>

    <section class="collection" aria-labelledby="collection-title">
      <h2 id="collection-title">Exponate in der Halle</h2>
      <div class="exhibits">
        <button v-for="exhibit in exhibits" :key="exhibit.id" class="exhibit" @click="inspect(exhibit.id)">
          {{ exhibit.title }} <span aria-hidden="true">↗</span>
        </button>
        <button v-for="item in shelves" :key="item.id" class="exhibit" @click="inspect('shelf-' + item.id)">
          {{ item.title }} <span aria-hidden="true">↗</span>
        </button>
      </div>
    </section>

    <section id="wissen" class="collection archive" aria-labelledby="knowledge-title">
      <h2 id="knowledge-title" ref="archiveHeading" tabindex="-1">Wissensübersicht</h2>
      <p v-if="entries.length === 0">Das Wissensarchiv ist noch leer. Hier erscheinen die ersten beantworteten historischen Fragen mit ihren Quellen.</p>
      <article v-for="entry in entries" :id="'thema-' + entry.id" :key="entry.id">
        <h3>{{ entry.title }}</h3>
        <p class="metadata">{{ entry.place }} · {{ entry.period }}</p>
        <p><strong>{{ entry.question }}</strong></p>
        <p>{{ entry.answer }}</p>
        <h4>Historische Unsicherheit</h4>
        <p>{{ entry.uncertainty }}</p>
        <h4>Quellen</h4>
        <ul>
          <li v-for="(source, index) in entry.sources" :key="index">
            <a v-if="source.url" :href="source.url">{{ source.title }}</a>
            <span v-else>{{ source.title }}</span> · {{ source.locator }}
          </li>
        </ul>
        <template v-if="entry.sceneIds.length">
          <h4>Verknüpfte Szenen</h4>
          <ul>
            <li v-for="scene in scenes.filter(item => entry.sceneIds.includes(item.id))" :key="scene.id">
              <a v-if="scene.id === 'archive-room'" href="#start">{{ scene.title }}</a>
              <span v-else>{{ scene.title }} · {{ scene.status === 'planned' ? 'in Planung' : 'verfügbar' }}</span>
            </li>
          </ul>
        </template>
      </article>
    </section>

  </main>
  <footer>Die Archivhalle ist frei gestaltet.</footer>
</template>
