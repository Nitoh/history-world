<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { entries, exhibits, scenes, type Exhibit } from './archive'
import { createRoom } from './room'

const host = ref<HTMLElement>()
const bookPage = ref(0)
const enterButton = ref<HTMLButtonElement>()
const exhibitDialog = ref<HTMLDialogElement>()
const archiveHeading = ref<HTMLElement>()
const active = ref(false)
const visited = ref(false)
const roomError = ref('')
const ready = ref(false)
const target = ref<string | null>(null)
const selected = ref<Exhibit>()
const aimedAt = computed(() => exhibits.find(exhibit => exhibit.id === target.value))
const related = computed(() => entries.filter(entry => selected.value && entry.exhibitIds.includes(selected.value.id)))
const book = computed(() => selected.value?.id === 'catalog-book')
const currentEntry = computed(() => related.value[bookPage.value - 2])
const lastPage = computed(() => 1 + related.value.length)

function turnPage(offset: number) {
  bookPage.value = Math.min(lastPage.value, Math.max(0, bookPage.value + offset))
}

let room: ReturnType<typeof createRoom> | undefined
let previousFocus: HTMLElement | null = null
watch(bookPage, page => room?.setBookPage(page))

async function inspect(id: string) {
  const exhibit = exhibits.find(item => item.id === id)
  if (!exhibit) return
  previousFocus = !active.value && document.activeElement instanceof HTMLElement ? document.activeElement : null
  selected.value = exhibit
  bookPage.value = 0
  room?.pause()
  if (room) {
    host.value?.scrollIntoView({ block: 'center' })
    room.focus(id)
  }
  await nextTick()
  if (exhibitDialog.value && !exhibitDialog.value.open) exhibitDialog.value.showModal()
}

async function restoreFocus() {
  if (exhibitDialog.value?.open || selected.value === undefined) return
  selected.value = undefined
  room?.restoreView()
  await nextTick()
  const focus = previousFocus ?? enterButton.value
  previousFocus = null
  focus?.focus()
}

function showArchive() {
  exhibitDialog.value?.close()
  previousFocus = archiveHeading.value ?? null
  archiveHeading.value?.focus()
}

function enter() {
  roomError.value = ''
  room?.enter()
}

onMounted(() => {
  if (!host.value) return
  try {
    room = createRoom(host.value, {
      active(value) {
        active.value = value
        if (value) visited.value = true
        if (!value && !selected.value) nextTick(() => enterButton.value?.focus())
      },
      target: value => { target.value = value },
      inspect,
      error: () => {
        roomError.value = 'Die Maussteuerung konnte nicht aktiviert werden. Die Exponate und die Wissensübersicht sind weiter unten verfügbar.'
      },
    })
    ready.value = true
  } catch {
    roomError.value = 'Der 3D-Raum konnte auf diesem Gerät nicht geladen werden. Die Exponate und die Wissensübersicht sind weiter unten verfügbar.'
  }
})
onBeforeUnmount(() => room?.dispose())
</script>

<template>
  <header class="site-header">
    <a class="wordmark" href="#start">History World</a>
    <a href="#wissen">Wissensübersicht</a>
  </header>
  <main id="start">
    <section class="room" aria-labelledby="room-title">
      <div ref="host" class="room-canvas"></div>
      <div v-if="!active && !selected" class="room-intro">
        <h1 id="room-title">Die Archivhalle</h1>
        <p>Folge dem Mittelgang zu den Exponaten oder nimm die Treppe rechts zur Galerie.</p>
        <button v-if="ready" ref="enterButton" class="primary" @click="enter">
          {{ visited ? 'Raum fortsetzen' : 'Raum betreten' }}
        </button>
        <p v-if="roomError" role="status">{{ roomError }}</p>
      </div>
      <h1 v-else id="room-title" class="sr-only">Die Archivhalle</h1>
      <div v-if="active" class="aim" :class="{ 'has-target': aimedAt }" aria-hidden="true">+</div>
      <div v-if="active && aimedAt" class="target" role="status">{{ aimedAt.title }} · E oder Klick</div>
    </section>

    <div class="controls"><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> oder Pfeiltasten zum Gehen
      <span>Maus zum Umsehen</span> <span><kbd>E</kbd> oder Klick zum Untersuchen</span> <span><kbd>Esc</kbd> zum Pausieren</span>
    </div>

    <section class="collection" aria-labelledby="collection-title">
      <h2 id="collection-title">Exponate in der Halle</h2>
      <div class="exhibits">
        <button v-for="exhibit in exhibits" :key="exhibit.id" class="exhibit" @click="inspect(exhibit.id)">
          {{ exhibit.title }} <span aria-hidden="true">↗</span>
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

    <dialog ref="exhibitDialog" :class="{ 'exhibit-focus': ready }" aria-labelledby="exhibit-title"
      @close="restoreFocus" @keydown.left.prevent="book && turnPage(-1)" @keydown.right.prevent="book && turnPage(1)">
      <template v-if="selected">
        <h2 id="exhibit-title">{{ selected.title }}</h2>
        <template v-if="book">
          <section class="book-spread" :class="{ 'book-cover': bookPage === 0 }" aria-live="polite">
            <template v-if="bookPage === 0">
              <h3>Katalog der Sammlung</h3>
              <p>{{ selected.description }}</p>
            </template>
            <template v-else-if="bookPage === 1">
              <h3>Inhaltsverzeichnis</h3>
              <p v-if="!related.length">Die Sammlung wartet auf ihren ersten historischen Eintrag.</p>
              <ol v-else>
                <li v-for="(entry, index) in related" :key="entry.id">
                  <button class="page-link" @click="bookPage = index + 2">{{ entry.title }}</button>
                </li>
              </ol>
            </template>
            <template v-else-if="currentEntry">
              <h3>{{ currentEntry.title }}</h3>
              <p>{{ currentEntry.place }} · {{ currentEntry.period }}</p>
              <p>{{ currentEntry.question }}</p>
              <a :href="'#thema-' + currentEntry.id" @click="exhibitDialog?.close()">Eintrag und Quellen lesen</a>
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
          <ul v-if="related.length">
            <li v-for="entry in related" :key="entry.id"><a :href="'#thema-' + entry.id" @click="exhibitDialog?.close()">{{ entry.title }}</a></li>
          </ul>
        </template>
        <div class="dialog-actions">
          <a href="#wissen" @click="showArchive">Zur Wissensübersicht</a>
          <form method="dialog"><button class="primary" autofocus>Schließen</button></form>
        </div>
      </template>
    </dialog>
  </main>
  <footer>Die Archivhalle ist frei gestaltet.</footer>
</template>
