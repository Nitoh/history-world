<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { createRoom } from '../room'
import { loadMarketCharacters } from '../rendering/fishmonger'
import { buildMarket, stations } from './luebeck-market'

defineProps<{ setting: string; settingNote: string; context: string }>()

const host = ref<HTMLElement>()
const active = ref(false)
const touch = ref(false)
const unavailable = ref(false)
const seen = ref<keyof typeof stations>()
const target = ref<keyof typeof stations>()
const focused = computed(() => target.value ? stations[target.value] : undefined)
const selected = computed(() => seen.value ? stations[seen.value] : undefined)
let world: ReturnType<typeof createRoom> | undefined
let closeTimer: number | undefined
let distanceTimer: number | undefined
let drag: { id: number; x: number; y: number } | undefined
const movement = [['KeyW', '↑', 'Vorwärts'], ['KeyA', '←', 'Nach links'],
  ['KeyS', '↓', 'Rückwärts'], ['KeyD', '→', 'Nach rechts']] as const

function station(id: string | null) {
  return id && Object.hasOwn(stations, id) ? id as keyof typeof stations : undefined
}

const voices: Record<string, [string, number, number]> = {
  'gate-guard-left': ['Halt. Das Tor bleibt geschlossen. Geht zurück zum Markt.', .73, .83],
  'gate-guard-right': ['Hier endet der Durchgang. Auf dem Markt könnt Ihr Euch frei umsehen.', .84, .88],
  fishmonger: ['Frischer Fisch am Stand. Den übrigen Fang machen wir mit Salz haltbar.', .93, .94],
  clothier: ['Fühlt den Unterschied. Dieser Stoff hier ist dichter gewebt.', 1.13, .93],
  weaver: ['Ich suche einen dichten Stoff für einen Mantel.', 1.04, .87],
  cook: ['Erst sehe ich mir den Fang an. Dann gehe ich weiter.', .96, 1],
  potter: ['Hier findet Ihr Krüge und Schalen.', .88, .87],
  'fruit-seller': ['Seht Euch die Auslage an. Welchen Apfel möchtet Ihr?', 1.21, .98],
  porter: ['Die Waren müssen vom Schiff zum Speicher und dann hierher.', .82, .94],
  monk: ['Guten Morgen. Ich bin auf dem Weg durch die Stadt.', .83, .93],
  shopper: ['Ich sehe mich nach Waren aus dem Umland um.', 1.16, .88],
  journeyman: ['Ich bin Handwerksgeselle. Heute führt mich mein Weg über den Markt.', 1.01, .99],
}
let utterance: SpeechSynthesisUtterance | undefined
function speak(id: string) {
  const line = voices[id]
  if (!line || !window.speechSynthesis) return
  const [text, pitch, rate] = line
  utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'de-DE'
  utterance.pitch = pitch
  utterance.rate = rate
  window.speechSynthesis.speak(utterance)
}

function closeDialogue() {
  if (utterance) window.speechSynthesis.cancel()
  utterance = undefined
  seen.value = undefined
  window.clearTimeout(closeTimer)
  window.clearInterval(distanceTimer)
}

function showDialogue(id: string) {
  closeDialogue()
  const speaker = station(id)
  if (!speaker) return
  seen.value = speaker
  speak(speaker)
  closeTimer = window.setTimeout(closeDialogue, 16_000)
  distanceTimer = window.setInterval(() => {
    if ((world?.targetDistance(speaker) ?? Infinity) > 3.2) closeDialogue()
  }, 150)
}

function start() {
  closeDialogue()
  world?.enter(touch.value)
}

function dragStart(event: PointerEvent) {
  if (!touch.value || !active.value || drag) return
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
  ;(event.target as HTMLElement).setPointerCapture(event.pointerId)
}

function dragMove(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return
  world?.look(event.clientX - drag.x, event.clientY - drag.y)
  drag.x = event.clientX
  drag.y = event.clientY
}

function dragEnd(event: PointerEvent) {
  if (drag?.id === event.pointerId) drag = undefined
}

function hold(event: PointerEvent, key: string) {
  ;(event.currentTarget as HTMLButtonElement).setPointerCapture(event.pointerId)
  world?.setMovement(key, true)
}

let closed = false
onMounted(async () => {
  touch.value = matchMedia('(pointer: coarse)').matches
  if (!host.value) return
  try {
    const characters = await loadMarketCharacters()
    if (closed) return
    world = createRoom(host.value, {
      active(value) { active.value = value; if (!value) closeDialogue() },
      target(id) { target.value = station(id) },
      inspect: showDialogue,
      error() { touch.value = true },
    }, (scene, quality, redraw) => buildMarket(scene, quality, redraw, characters, id => seen.value === id))
  } catch {
    unavailable.value = true
  }
})
onBeforeUnmount(() => { closed = true; closeDialogue(); world?.dispose() })
</script>

<template>
  <div class="market">
    <div ref="host" class="market-view" @pointerdown="dragStart" @pointermove="dragMove"
      @pointerup="dragEnd" @pointercancel="dragEnd" @lostpointercapture="dragEnd"></div>
    <div class="market-caption">
      <h2>Markt in Lübeck</h2>
      <p>{{ setting }}</p>
      <small v-if="!active">{{ settingNote }}</small>
      <small v-if="!active">Figurenmodelle · <a href="https://grab3d.com/models/characters/medieval-villager/" target="_blank" rel="noreferrer">Grab3D</a> · <a href="https://opengameart.org/content/bartender" target="_blank" rel="noreferrer">Bartender</a> · <a href="https://opengameart.org/content/old-lady" target="_blank" rel="noreferrer">Old Lady</a> · <a href="https://opengameart.org/content/monk" target="_blank" rel="noreferrer">Monk</a></small>
      <p v-if="!active && context" class="context">{{ context }}</p>
      <p v-if="unavailable">Der 3D-Schauplatz konnte auf diesem Gerät nicht geladen werden.</p>
      <button v-else-if="!active" class="primary" @click="start">Markt erkunden</button>
      <span v-if="active && !touch" class="market-controls">WASD · Maus · E zum Ansprechen oder Untersuchen · R zurück</span>
    </div>
    <div v-if="active" class="aim" :class="{ 'has-target': focused }" aria-hidden="true">+</div>
    <div v-if="active && focused && target !== seen" class="target" role="status">{{ focused.title }}{{ touch ? '' : ' · E' }}</div>
    <aside v-if="selected" class="market-station" aria-live="polite">
      <strong>{{ selected.title }}</strong>
      <p>{{ selected.text }}</p>
      <button v-if="touch" class="room-button" @click="closeDialogue">Schließen</button>
    </aside>
    <div v-if="touch && active" class="touch-ui" @contextmenu.prevent @selectstart.prevent>
      <div class="touch-pad" aria-label="Bewegen">
        <button v-for="[key, icon, label] in movement" :key="key" :aria-label="label"
          @pointerdown.prevent="hold($event, key)" @pointerup="world?.setMovement(key, false)"
          @pointercancel="world?.setMovement(key, false)" @lostpointercapture="world?.setMovement(key, false)">{{ icon }}</button>
      </div>
      <button class="primary touch-inspect" :disabled="!focused" @click="world?.inspect()">{{ target && ['clothier','fishmonger','porter','monk','shopper','journeyman','gate-guard-left','gate-guard-right'].includes(target) ? 'Ansprechen' : 'Untersuchen' }}</button>
    </div>
  </div>
</template>

<style scoped>
.market, .market-view { position: absolute; inset: 0; }
.market-view { touch-action: none; }
.market-caption, .market-station {
  position: absolute;
  color: #fff5e5;
  background: #231a14e8;
  border-radius: 0.4rem;
  padding: 0.7rem 0.9rem;
}
.market-caption { top: 0.8rem; left: 0.8rem; width: min(30rem, calc(100% - 2rem)); }
.market-caption h2 { font-size: 1.5rem; }
.market-caption p, .market-station p { margin-block: 0.35rem; }
.market-caption .context { font-size: 0.87rem; line-height: 1.4; }
.market-caption small, .market-controls { display: block; margin-bottom: 0.4rem; }
.market-station { bottom: 1rem; left: 50%; transform: translateX(-50%); width: min(27rem, calc(100% - 2rem)); }
@media (max-width: 800px) {
  .market-caption { top: 3.8rem; font-size: 0.82rem; }
  .market-station { bottom: 7.75rem; font-size: 0.85rem; }
}
</style>
