<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { entries, exhibits, scenes, type Exhibit } from './archive'
import { createRoom } from './room'

const host = ref<HTMLElement>()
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
let room: ReturnType<typeof createRoom> | undefined
let previousFocus: HTMLElement | null = null

async function inspect(id: string) {
  const exhibit = exhibits.find(item => item.id === id)
  if (!exhibit) return
  previousFocus = active.value ? null : document.activeElement instanceof HTMLElement ? document.activeElement : null
  selected.value = exhibit
  room?.pause()
  await nextTick()
  if (exhibitDialog.value && !exhibitDialog.value.open) exhibitDialog.value.showModal()
}

async function restoreFocus() {
  if (exhibitDialog.value?.open || selected.value === undefined) return
  selected.value = undefined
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
      <div v-if="!active" class="room-intro">
        <h1 id="room-title">Das Archivzimmer</h1>
        <p>Geh zu einem Exponat und finde heraus, was es mit dem Archiv zu tun hat.</p>
        <button v-if="ready" ref="enterButton" class="primary" @click="enter">
          {{ visited ? 'Raum fortsetzen' : 'Raum betreten' }}
        </button>
        <p v-if="roomError" role="status">{{ roomError }}</p>
      </div>
      <h1 v-else id="room-title" class="sr-only">Das Archivzimmer</h1>
      <div v-if="active" class="aim" :class="{ 'has-target': aimedAt }" aria-hidden="true">+</div>
      <div v-if="active && aimedAt" class="target" role="status">{{ aimedAt.title }} · E oder Klick</div>
    </section>

    <div class="controls"><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> oder Pfeiltasten zum Gehen
      <span>Maus zum Umsehen</span> <span><kbd>E</kbd> oder Klick zum Untersuchen</span> <span><kbd>Esc</kbd> zum Pausieren</span>
    </div>

    <section class="collection" aria-labelledby="collection-title">
      <h2 id="collection-title">Exponate im Raum</h2>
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

    <dialog ref="exhibitDialog" aria-labelledby="exhibit-title" @close="restoreFocus">
      <template v-if="selected">
        <h2 id="exhibit-title">{{ selected.title }}</h2>
        <p>{{ selected.description }}</p>
        <ul v-if="related.length">
          <li v-for="entry in related" :key="entry.id"><a :href="'#thema-' + entry.id" @click="exhibitDialog?.close()">{{ entry.title }}</a></li>
        </ul>
        <div class="dialog-actions">
          <a href="#wissen" @click="showArchive">Zur Wissensübersicht</a>
          <form method="dialog"><button class="primary" autofocus>Schließen</button></form>
        </div>
      </template>
    </dialog>
  </main>
  <footer>Die Darstellung des Archivzimmers ist frei gestaltet.</footer>
</template>
