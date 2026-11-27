import * as THREE from 'three'

import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

export function createHistoryRenderer(host: HTMLElement, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  const bounce = new RoomEnvironment()
  const generator = new THREE.PMREMGenerator(renderer)
  const reflection = generator.fromScene(bounce, 0.06)
  scene.environment = reflection.texture
  scene.environmentIntensity = 0.32
  bounce.dispose()
  generator.dispose()
  const canvas = renderer.domElement
  let disposed = false
  const draw = () => { if (!disposed) renderer.render(scene, camera) }
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.AgXToneMapping
  renderer.toneMappingExposure = 1.22
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  canvas.setAttribute('aria-hidden', 'true')
  host.append(canvas)

  const observer = new ResizeObserver(() => {
    const width = Math.max(host.clientWidth, 1)
    const height = Math.max(host.clientHeight, 1)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 3, Math.sqrt(7_500_000 / (width * height))))
    renderer.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    draw()
  })
  observer.observe(host)

  return {
    canvas,
    anisotropy: renderer.capabilities.getMaxAnisotropy(),
    draw,
    loop(callback: ((time: number) => void) | null) { renderer.setAnimationLoop(callback) },
    dispose() {
      disposed = true
      observer.disconnect()
      renderer.setAnimationLoop(null)
      scene.environment = null
      reflection.dispose()
      renderer.dispose()
      canvas.remove()
    },
  }
}

export function morningSkyMaterial(sunPosition: THREE.Vector3, windowView = false) {
  const sunDirection = sunPosition.clone().normalize()
  return new THREE.ShaderMaterial({
    side: windowView ? THREE.DoubleSide : THREE.BackSide,
    depthWrite: windowView,
    uniforms: {
      clock: { value: 0 },
      sunDirection: { value: sunDirection },
    },
    vertexShader: `
      varying vec3 direction;
      void main() {
        vec4 local = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          local = instanceMatrix * local;
        #endif
        direction = ${windowView ? '(modelMatrix * local).xyz - cameraPosition' : 'position'};
        gl_Position = projectionMatrix * modelViewMatrix * local;
      }
    `,
    fragmentShader: `
      uniform float clock;
      uniform vec3 sunDirection;
      varying vec3 direction;
      float hash(vec2 point) {
        return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 point) {
        vec2 cell = floor(point), fraction = fract(point);
        fraction = fraction * fraction * (3.0 - 2.0 * fraction);
        return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), fraction.x),
          mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), fraction.x), fraction.y);
      }
      float clouds(vec2 point) {
        return noise(point) * 0.52 + noise(point * 2.04 + 3.0) * 0.25
          + noise(point * 4.17) * 0.13 + noise(point * 8.35 + 1.0) * 0.065
          + noise(point * 16.6) * 0.035;
      }
      void main() {
        vec3 view = normalize(direction);
        float height = max(0.0, view.y);
        vec3 color = mix(vec3(0.75, 0.81, 0.82), vec3(0.15, 0.36, 0.67), pow(height, 0.52));
        float towardSun = max(0.0, dot(view, sunDirection));
        vec2 plane = view.xz / max(0.24, height + 0.14) * 3.6 + vec2(clock * 0.028, clock * 0.010);
        float field = clouds(plane);
        float plume = smoothstep(0.48, 0.68, field) * smoothstep(0.015, 0.23, height);
        vec3 cloud = mix(vec3(0.63, 0.67, 0.72), vec3(1.05, 1.01, 0.94),
          clamp((clouds(plane + sunDirection.xz * 0.22) - field) * 1.8 + 0.59, 0.0, 1.0));
        color = mix(color, cloud, plume * 0.94);
        color += vec3(0.46, 0.27, 0.104) * pow(towardSun, 23.0) * (1.0 - plume * 0.65);
        color += vec3(4.3, 3.1, 1.64) * smoothstep(0.99940, 0.99983, towardSun) * (1.0 - plume);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

export function addMorningSky(scene: THREE.Scene, sunPosition: THREE.Vector3) {
  const material = morningSkyMaterial(sunPosition)
  const dome = new THREE.Mesh(new THREE.SphereGeometry(57, 40, 22), material)
  dome.renderOrder = -20
  dome.frustumCulled = false
  scene.add(dome)
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  return (delta: number, viewer: THREE.Vector3) => {
    dome.position.copy(viewer)
    if (!reducedMotion.matches) material.uniforms.clock.value += delta
  }
}
