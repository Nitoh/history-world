import * as THREE from 'three'
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'
import { buildHall } from './hall'

interface RoomEvents {
  active: (value: boolean) => void
  target: (id: string | null) => void
  inspect: (id: string) => void
  error: () => void
}

export function createRoom(host: HTMLElement, events: RoomEvents, buildWorld: (...args: Parameters<typeof buildHall>) => ReturnType<typeof buildHall> & { tick?: (delta: number, viewer: THREE.Vector3) => void } = buildHall) {
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(65, 1, 0.05, 65)
  camera.position.set(0, 1.64, 12.6)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.2
  const canvas = renderer.domElement
  canvas.setAttribute('aria-hidden', 'true')
  host.append(canvas)
  const controls = new PointerLockControls(camera, canvas)
  let disposed = false
  const render = () => { if (!disposed) renderer.render(scene, camera) }
  const { solids, obstacles, surfaces, exhibits, displayBook, tick } =
    buildWorld(scene, renderer.capabilities.getMaxAnisotropy(), render)
  scene.updateMatrixWorld(true)
  const eyeHeight = 1.64
  let ground = 0
  let focusFrame = 0
  let pageFrame = 0
  let currentPage = 0
  let walkPose: { position: THREE.Vector3; rotation: THREE.Quaternion } | undefined
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

  const observer = new ResizeObserver(() => {
    const width = Math.max(host.clientWidth, 1)
    const height = Math.max(host.clientHeight, 1)
    // Retain native Retina resolution while limiting large canvases on high-DPI screens.
    const ratio = Math.min(window.devicePixelRatio, 3, Math.sqrt(7_500_000 / (width * height)))
    renderer.setPixelRatio(ratio)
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
  const rayObjects = solids
  let target: string | null = null
  let lastFrame = 0
  let started = false
  let touchMode = false
  let inspecting = false
  let returning = false
  const lookAngles = new THREE.Euler(0, 0, 0, 'YXZ')

  function updateTarget(next: string | null) {
    if (target === next) return
    target = next
    events.target(target)
  }

  function inspect() {
    if (started && !inspecting && !returning && target) events.inspect(target)
  }

  function keyDown(event: KeyboardEvent) {
    if (!started || inspecting) return
    if (movementKeys.includes(event.code)) {
      event.preventDefault()
      keys.add(event.code)
    }
    if ((event.code === 'KeyE' || event.code === 'Enter') && !event.repeat) inspect()
    if (event.code === 'Escape' && !controls.isLocked) stop()
  }

  const keyUp = (event: KeyboardEvent) => { keys.delete(event.code) }
  const clearKeys = () => keys.clear()
  function walkLevel(x: number, z: number) {
    let height: number | undefined
    for (const surface of surfaces) {
      if (Math.abs(x - surface.x) > surface.width / 2 ||
          Math.abs(z - surface.z) > surface.depth / 2 ||
          Math.abs(surface.height - ground) > 0.23) continue
      height = Math.max(height ?? -Infinity, surface.height)
    }
    return height
  }

  function tryStep(x: number, z: number) {
    const height = walkLevel(x, z)
    if (height === undefined) return
    const blocked = obstacles.some(({ min, max }) =>
      height < max.y && height + 1.82 > min.y &&
      x > min.x - 0.22 && x < max.x + 0.22 && z > min.z - 0.22 && z < max.z + 0.22)
    if (blocked) return
    ground = height
    camera.position.x = x
    camera.position.z = z
  }

  function move(right: number, forward: number) {
    const { x, z } = camera.position
    controls.moveRight(right)
    controls.moveForward(forward)
    const { x: nextX, z: nextZ } = camera.position
    camera.position.set(x, camera.position.y, z)
    tryStep(nextX, z)
    tryStep(camera.position.x, nextZ)
  }

  function animateCamera(position: THREE.Vector3, rotation: THREE.Quaternion, complete?: () => void) {
    cancelAnimationFrame(focusFrame)
    const from = camera.position.clone()
    const angle = camera.quaternion.clone()
    const start = performance.now()
    function update(now: number) {
      const t = reducedMotion.matches ? 1 : Math.min(1, (now - start) / 450)
      const smooth = t * t * (3 - 2 * t)
      camera.position.lerpVectors(from, position, smooth)
      camera.quaternion.slerpQuaternions(angle, rotation, smooth)
      renderer.render(scene, camera)
      if (t < 1) focusFrame = requestAnimationFrame(update)
      else complete?.()
    }
    update(start)
  }

  function restoreView(animate: boolean) {
    if (!walkPose) return
    const { position, rotation } = walkPose
    if (animate) {
      returning = true
      animateCamera(position, rotation, () => { returning = false; walkPose = undefined })
      return
    }
    cancelAnimationFrame(focusFrame)
    camera.position.copy(position)
    camera.quaternion.copy(rotation)
    walkPose = undefined
  }

  function frame(now: number) {
    if (!started || inspecting || returning) return
    const delta = Math.min((now - lastFrame) / 1000, 0.04)
    lastFrame = now
    const forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) -
      Number(keys.has('KeyS') || keys.has('ArrowDown'))
    const right = Number(keys.has('KeyD') || keys.has('ArrowRight')) -
      Number(keys.has('KeyA') || keys.has('ArrowLeft'))
    const speed = 3.35 * delta / (Math.hypot(right, forward) || 1)
    move(right * speed, forward * speed)
    const eyeOffset = ground + eyeHeight - camera.position.y
    camera.position.y += Math.abs(eyeOffset) < 0.004 ? eyeOffset : eyeOffset * (1 - Math.exp(-22 * delta))
    if (tick) {
      tick(delta, camera.position)
      scene.updateMatrixWorld()
    }
    camera.updateMatrixWorld()
    ray.setFromCamera(center, camera)
    const hit = ray.intersectObjects(rayObjects, false)[0]
    updateTarget(hit?.object.userData.exhibitId ?? null)
    renderer.render(scene, camera)
  }

  function start() {
    if (started) return
    restoreView(false)
    started = true
    lastFrame = performance.now()
    events.active(true)
    renderer.setAnimationLoop(frame)
  }

  function stop() {
    started = false
    touchMode = false
    clearKeys()
    updateTarget(null)
    renderer.setAnimationLoop(null)
    events.active(false)
  }

  controls.addEventListener('lock', start)
  controls.addEventListener('unlock', () => { if (!touchMode && !inspecting && !returning) stop() })
  window.addEventListener('keydown', keyDown)
  window.addEventListener('keyup', keyUp)
  window.addEventListener('blur', clearKeys)
  document.addEventListener('visibilitychange', clearKeys)
  function requestMouse(report: boolean) {
    if (!canvas.requestPointerLock) {
      if (report) events.error()
      return
    }
    try {
      const result: Promise<void> | undefined = canvas.requestPointerLock()
      result?.catch(() => { if (report) events.error() })
    } catch {
      if (report) events.error()
    }
  }
  const mouseInspect = () => {
    if (touchMode || !started || inspecting || returning) return
    if (controls.isLocked) inspect()
    else requestMouse(false)
  }
  canvas.addEventListener('click', mouseInspect)

  return {
    holdView() {
      inspecting = true
      clearKeys()
      updateTarget(null)
      if (document.pointerLockElement === canvas) controls.unlock()
    },
    reclaimMouse() {
      if (started && !touchMode && !controls.isLocked) requestMouse(false)
    },
    focus(id: string) {
      const object = exhibits[id]
      if (!object) return
      walkPose ??= { position: camera.position.clone(), rotation: camera.quaternion.clone() }
      // Aim a little below the object so the detail panel can sit underneath it.
      const shot = camera.clone()
      if (id.startsWith('shelf-')) {
        shot.position.set(object.x - Math.sign(object.x) * 2.35, object.y + 0.12, object.z + 0.42)
        shot.lookAt(object.x, object.y - 0.12, object.z)
      } else if (id === 'basement-gate') {
        shot.position.set(object.x + 0.34, 1.68, object.z - 2)
        shot.lookAt(object)
      } else if (id === 'orientation-globe') {
        shot.position.set(object.x + 0.44, object.y + 0.27, object.z + 1.55)
        shot.lookAt(object.x, object.y - 0.24, object.z)
      } else {
        shot.position.set(object.x + 0.14, object.y + 0.78, object.z + 1.37)
        shot.lookAt(object.x, object.y - 0.30, object.z)
      }
      animateCamera(shot.position, shot.quaternion)
    },
    setBookPage(page: number) {
      cancelAnimationFrame(pageFrame)
      const previous = currentPage
      currentPage = page
      if (page === previous) return
      displayBook(page > 0)
      renderer.render(scene, camera)
      if (page < 2 && previous < 2 || page === 0 || reducedMotion.matches) return
      const start = performance.now()
      const direction = page > previous ? 1 : -1
      function turn(now: number) {
        const t = Math.min(1, (now - start) / 360)
        const angle = (direction > 0 ? t : 1 - t) * Math.PI
        displayBook(true, t === 1 ? undefined : angle)
        renderer.render(scene, camera)
        if (t < 1) pageFrame = requestAnimationFrame(turn)
      }
      turn(start)
    },
    restoreView() {
      cancelAnimationFrame(pageFrame)
      currentPage = 0
      displayBook(false)
      restoreView(true)
      inspecting = false
    },
    enter(touch: boolean) {
      if (touch) {
        touchMode = true
        start()
        return
      }
      requestMouse(true)
    },
    look(dx: number, dy: number) {
      if (!started || inspecting || returning || controls.isLocked) return
      lookAngles.setFromQuaternion(camera.quaternion)
      lookAngles.y -= dx * 0.004
      lookAngles.x = THREE.MathUtils.clamp(lookAngles.x - dy * 0.004, -1.49, 1.49)
      camera.quaternion.setFromEuler(lookAngles)
    },
    setMovement(key: string, pressed: boolean) {
      if (pressed && started && !inspecting && touchMode) keys.add(key)
      else keys.delete(key)
    },
    inspect,
    pause() {
      stop()
      if (document.pointerLockElement === canvas) controls.unlock()
    },
    dispose() {
      disposed = true
      if (document.pointerLockElement === canvas) controls.unlock()
      controls.dispose()
      renderer.setAnimationLoop(null)
      cancelAnimationFrame(focusFrame)
      cancelAnimationFrame(pageFrame)
      observer.disconnect()
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', clearKeys)
      document.removeEventListener('visibilitychange', clearKeys)
      canvas.removeEventListener('click', mouseInspect)
      const usedMaterials = new Set<THREE.Material>()
      scene.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose()
          for (const material of [object.material].flat()) usedMaterials.add(material)
        }
      })
      const textures = new Set<THREE.Texture>()
      for (const material of usedMaterials) {
        if (material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshBasicMaterial) {
          if (material.map) textures.add(material.map)
        }
        if (material instanceof THREE.MeshStandardMaterial) {
          if (material.normalMap) textures.add(material.normalMap)
          if (material.bumpMap) textures.add(material.bumpMap)
        }
        material.dispose()
      }
      for (const texture of textures) texture.dispose()
      scene.traverse(object => {
        if (object instanceof THREE.SpotLight || object instanceof THREE.DirectionalLight) object.shadow.dispose()
      })
      renderer.dispose()
      canvas.remove()
    },
  }
}
