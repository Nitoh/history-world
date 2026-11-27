import * as THREE from 'three'
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'

interface RoomEvents {
  active: (value: boolean) => void
  target: (id: string | null) => void
  inspect: (id: string) => void
  error: () => void
}

export function createRoom(host: HTMLElement, events: RoomEvents) {
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(65, 1, 0.05, 35)
  camera.position.set(0, 1.64, 3.3)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.4
  const canvas = renderer.domElement
  canvas.setAttribute('aria-hidden', 'true')
  host.append(canvas)
  const controls = new PointerLockControls(camera, canvas)
  const interactives: THREE.Mesh[] = []
  const solids: THREE.Mesh[] = []
  const obstacles: THREE.Box3[] = []
  const materials = {
    wood: new THREE.MeshStandardMaterial({ color: 0x4c2b23, roughness: 0.83 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x784b32, roughness: 0.68 }),
    plaster: new THREE.MeshStandardMaterial({ color: 0x817568 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc4934d, metalness: 0.5, roughness: 0.38 }),
    paper: new THREE.MeshStandardMaterial({ color: 0xcdaa75 }),
    felt: new THREE.MeshStandardMaterial({ color: 0x234844 }),
  }

  function box(x: number, y: number, z: number, w: number, h: number, d: number,
    material: THREE.Material, solid = false) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
    mesh.position.set(x, y, z)
    scene.add(mesh)
    if (solid) {
      solids.push(mesh)
      obstacles.push(new THREE.Box3().setFromObject(mesh))
    }
    return mesh
  }

  function exhibit(mesh: THREE.Mesh, id: string) {
    mesh.userData.exhibitId = id
    interactives.push(mesh)
  }

  // Walls and furniture share their visible dimensions with the collision checks.
  box(0, -0.12, 0, 12, 0.2, 10, materials.wood)
  const boards = [0x4d3027, 0x52352b, 0x57382d, 0x593b30, 0x644336]
    .map(color => new THREE.MeshStandardMaterial({ color }))
  for (let column = 0; column < 30; column++) {
    for (let row = 0; row < 5; row++) {
      box(-5.8 + column * 0.4, -0.015, -4 + row * 2, 0.39, 0.03, 1.99,
        boards[(column * 13 + row * 17) % boards.length]!)
    }
  }
  box(0, 4.15, 0, 12, 0.2, 10, materials.wood)
  for (const z of [-5, 5]) {
    box(0, 2, z, 12, 4.2, 0.22, materials.plaster, true)
    box(0, 0.23, z * 0.971, 12, 0.46, 0.16, materials.trim)
  }
  for (const x of [-6, 6]) {
    box(x, 2, 0, 0.22, 4.2, 10, materials.plaster, true)
    box(x * 0.971, 0.23, 0, 0.16, 0.46, 10, materials.trim)
  }

  const spines = [0x884b3a, 0x31544e, 0x957541, 0x554a66, 0x623c37]
    .map(color => new THREE.MeshStandardMaterial({ color }))
  for (const x of [-4.1, -2.05, 2.05, 4.1]) {
    box(x, 1.65, -4.53, 1.92, 3.3, 0.65, materials.wood, true)
    for (let shelf = 0; shelf < 4; shelf++) {
      const y = 0.38 + shelf * 0.73
      box(x, y, -4.08, 1.95, 0.1, 0.38, materials.trim, true)
      for (let slot = 0; slot < 9; slot++) {
        const height = 0.24 + ((slot * 7 + shelf * 2) % 8) * 0.038
        box(x - 0.77 + slot * 0.19, y + 0.05 + height / 2, -4.09,
          0.14, height, 0.29, spines[(slot + shelf) % spines.length]!, true)
      }
    }
  }

  for (const x of [-1.92, 1.92]) {
    box(x, 0.49, -0.75, 1.23, 0.98, 1.04, materials.wood, true)
    box(x, 0.99, -0.75, 1.36, 0.13, 1.18, materials.trim, true)
    box(x, 1.063, -0.75, 1.19, 0.02, 1.01, materials.felt)
    box(x, 0.77, -0.22, 0.63, 0.19, 0.025, materials.brass)
  }
  const bookCover = new THREE.MeshStandardMaterial({ color: 0x8c3f31 })
  for (const y of [1.10, 1.24]) {
    exhibit(box(-1.92, y, -0.75, 0.66, 0.04, 0.48, bookCover), 'catalog-book')
  }
  exhibit(box(-1.92, 1.17, -0.75, 0.62, 0.10, 0.44, materials.paper), 'catalog-book')
  exhibit(box(-1.92, 1.265, -0.75, 0.36, 0.012, 0.22, materials.brass), 'catalog-book')

  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 20),
    new THREE.MeshStandardMaterial({ color: 0x377671, roughness: 0.6 }))
  globe.position.set(1.92, 1.44, -0.75)
  scene.add(globe)
  exhibit(globe, 'orientation-globe')
  for (const tilt of [0, Math.PI / 2, Math.PI / 3]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.008, 8, 48), materials.brass)
    ring.position.copy(globe.position)
    ring.rotation.set(tilt, tilt / 2, 0.25)
    scene.add(ring)
    exhibit(ring, 'orientation-globe')
  }
  exhibit(box(1.92, 1.13, -0.75, 0.18, 0.14, 0.18, materials.brass), 'orientation-globe')

  scene.add(new THREE.HemisphereLight(0xffe8cb, 0x605a6d, 1.55))
  const key = new THREE.DirectionalLight(0xffd9a4, 1.85)
  key.position.set(2.8, 4, 3)
  scene.add(key)
  for (const x of [-3.5, 0, 3.5]) {
    box(x, 3.78, -2.8, 0.25, 0.26, 0.25,
      new THREE.MeshBasicMaterial({ color: 0xffcb7d }))
    box(x, 3.99, -2.8, 0.06, 0.22, 0.06, materials.brass)
    const light = new THREE.PointLight(0xffc580, 19, 9)
    light.position.set(x, 3.57, -2.8)
    scene.add(light)
  }

  const observer = new ResizeObserver(() => {
    const width = Math.max(host.clientWidth, 1)
    const height = Math.max(host.clientHeight, 1)
    renderer.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  })
  observer.observe(host)

  const keys = new Set<string>()
  const movementKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']
  const ray = new THREE.Raycaster()
  ray.far = 2.35
  const center = new THREE.Vector2()
  const rayObjects = [...interactives, ...solids]
  let target: string | null = null
  let lastFrame = 0
  let started = false

  function updateTarget(next: string | null) {
    if (target === next) return
    target = next
    events.target(target)
  }

  function inspect() {
    if (started && target) events.inspect(target)
  }

  function keyDown(event: KeyboardEvent) {
    if (!started) return
    if (movementKeys.includes(event.code)) {
      event.preventDefault()
      keys.add(event.code)
    }
    if (event.code === 'KeyE' && !event.repeat) inspect()
  }

  const keyUp = (event: KeyboardEvent) => { keys.delete(event.code) }
  const clearKeys = () => keys.clear()
  const pointerError = () => events.error()
  const collided = () => obstacles.some(({ min, max }) =>
    camera.position.x > min.x - 0.25 && camera.position.x < max.x + 0.25 &&
    camera.position.z > min.z - 0.25 && camera.position.z < max.z + 0.25)

  function move(right: number, forward: number) {
    const { x, z } = camera.position
    controls.moveRight(right)
    controls.moveForward(forward)
    const nextZ = camera.position.z
    camera.position.z = z
    if (collided()) camera.position.x = x
    camera.position.z = nextZ
    if (collided()) camera.position.z = z
  }

  function frame(now: number) {
    if (!started) return
    const delta = Math.min((now - lastFrame) / 1000, 0.04)
    lastFrame = now
    const forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) -
      Number(keys.has('KeyS') || keys.has('ArrowDown'))
    const right = Number(keys.has('KeyD') || keys.has('ArrowRight')) -
      Number(keys.has('KeyA') || keys.has('ArrowLeft'))
    const speed = 2.7 * delta / (Math.hypot(right, forward) || 1)
    move(right * speed, forward * speed)
    camera.updateMatrixWorld()
    ray.setFromCamera(center, camera)
    const hit = ray.intersectObjects(rayObjects, false)[0]
    updateTarget(hit?.object.userData.exhibitId ?? null)
    renderer.render(scene, camera)
  }

  controls.addEventListener('lock', () => {
    started = true
    lastFrame = performance.now()
    events.active(true)
    renderer.setAnimationLoop(frame)
  })
  controls.addEventListener('unlock', () => {
    started = false
    clearKeys()
    updateTarget(null)
    renderer.setAnimationLoop(null)
    events.active(false)
  })
  window.addEventListener('keydown', keyDown)
  window.addEventListener('keyup', keyUp)
  window.addEventListener('blur', clearKeys)
  document.addEventListener('pointerlockerror', pointerError)
  canvas.addEventListener('click', inspect)

  return {
    enter() {
      if (!canvas.requestPointerLock) return events.error()
      try {
        // Browsers return either a promise or undefined.
        const result: Promise<void> | undefined = canvas.requestPointerLock()
        result?.catch(pointerError)
      } catch {
        pointerError()
      }
    },
    pause() {
      if (document.pointerLockElement === canvas) controls.unlock()
    },
    dispose() {
      if (document.pointerLockElement === canvas) controls.unlock()
      controls.dispose()
      renderer.setAnimationLoop(null)
      observer.disconnect()
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', clearKeys)
      document.removeEventListener('pointerlockerror', pointerError)
      canvas.removeEventListener('click', inspect)
      const usedMaterials = new Set<THREE.Material>()
      scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose()
          for (const material of [object.material].flat()) usedMaterials.add(material)
        }
      })
      for (const material of usedMaterials) material.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}
