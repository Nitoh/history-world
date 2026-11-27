import * as THREE from 'three'
import brickColor from '../textures/market-brick-diff.webp'
import brickNormal from '../textures/market-brick-nor_gl.webp'
import pavingColor from '../textures/market-paving-diff.webp'
import pavingNormal from '../textures/market-paving-nor_gl.webp'
import timberColor from '../textures/wood.webp'
import timberNormal from '../textures/wood-normal.webp'
import { createMarketPeople } from './market-people'

const stations = {
  cloth: { title: 'Tuch und Gewandhaus', text: 'Tuchplomben aus Lübecker Grabungen belegen den Handel mit Stoffen. Das Gewandhaus der Gewandschneider stand am Markt und wurde Teil des Rathauses.' },
  fish: { title: 'Fisch und Salz', text: 'Salz machte Fisch länger haltbar. Lübeck war in den Ostseehandel mit Fisch eingebunden. Die ausgestellten Fässer und Körbe veranschaulichen das, ihre genaue Anordnung ist frei ergänzt.' },
  clothier: { title: 'Tuchhändlerin am Stand', text: 'Ich zeige dir verschieden dichte Gewebe. Händler und Käufer konnten Herkunft und Herkunftssiegel eines Tuchs prüfen. Die Figur und ihre Worte sind für die Szene erfunden.' },
  fishmonger: { title: 'Fischverkäufer am Stand', text: 'Mit Salz hält der Fang länger. Über die Ostsee gelangte unter anderem gesalzener Hering nach Lübeck. Die Figur und ihre Worte sind für die Szene erfunden.' },
  porter: { title: 'Lastenträger auf dem Markt', text: 'Waren mussten zwischen Schiff, Speicher und Markt bewegt werden. Dieser Lastenträger ist eine erfundene Figur, die diese Arbeit veranschaulicht.' },
  shopper: { title: 'Käuferin aus der Stadt', text: 'Regionale Märkte verbanden Stadt und Umland. Die Käuferin und ihr Weg sind für die Szene erfunden.' },
  journeyman: { title: 'Handwerksgeselle', text: 'Handwerk prägte die mittelalterliche Stadt. Der Geselle und sein Weg dienen der Veranschaulichung.' },
  council: { title: 'Rathaus und St. Marien', text: 'Markt, Rathaus und St. Marien bildeten ein räumlich enges Zentrum von Handel, städtischer Herrschaft und Religion. Die Fassaden und Sichtachsen sind für diese Szene vereinfacht.' },
} as const

export { stations }

export function buildMarket(scene: THREE.Scene, anisotropy: number, redraw: () => void) {
  const solids: THREE.Mesh[] = []
  const obstacles: THREE.Box3[] = []
  const block = new THREE.BoxGeometry()
  function texture(url: string, repeatX: number, repeatY: number, color: boolean) {
    const map = new THREE.TextureLoader().load(url, redraw)
    map.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.repeat.set(repeatX, repeatY)
    map.anisotropy = anisotropy
    return map
  }
  const surface = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.87 })
  function material(color: number, colorUrl: string, normalUrl: string, x: number, y: number, relief: number) {
    const result = surface(color)
    result.map = texture(colorUrl, x, y, true)
    result.normalMap = texture(normalUrl, x, y, false)
    result.normalScale.setScalar(relief)
    return result
  }
  const brick = material(0xdcc1a9, brickColor, brickNormal, 2, 3, 0.74)
  const cobble = material(0xc6b7a2, pavingColor, pavingNormal, 19, 21, 0.8)
  const oak = material(0xc7a488, timberColor, timberNormal, 1, 1, 0.47)
  const plaster = surface(0xcbbc92)
  const dark = surface(0x392c21)
  const roof = surface(0x703e34)
  const copper = surface(0x436058)
  const stone = surface(0xb3a58e)
  const canvasCloth = [0x9b6549, 0xc0a77e, 0x677468].map(color => surface(color))
  const garments = [0x4d5148, 0x805149, 0x65644a, 0x9a8067].map(color => surface(color))

  function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
    const object = new THREE.Mesh(geometry, material)
    object.position.set(x, y, z)
    object.castShadow = true
    object.receiveShadow = true
    scene.add(object)
    return object
  }
  function box(x: number, y: number, z: number, w: number, h: number, d: number,
    material: THREE.Material, collision = false, station?: keyof typeof stations) {
    const object = mesh(block, material, x, y, z)
    object.scale.set(w, h, d)
    if (collision) obstacles.push(new THREE.Box3().setFromObject(object))
    if (station) object.userData.exhibitId = station
    if (collision || station) solids.push(object)
    return object
  }
  function section(points: [number, number][], depth: number, material: THREE.Material, x: number, y: number, z: number) {
    const shape = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b)))
    return mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), material, x, y, z)
  }

  scene.background = new THREE.Color(0xc4d4dc)
  scene.fog = new THREE.Fog(0xc4d4dc, 32, 65)
  box(0, -0.12, 1, 38, 0.24, 46, cobble)
  scene.add(new THREE.HemisphereLight(0xe7eff9, 0x978c7c, 1.55))
  const sun = new THREE.DirectionalLight(0xffe5bc, 2.32)
  sun.position.set(-18, 22, 13)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.left = sun.shadow.camera.bottom = -23
  sun.shadow.camera.right = sun.shadow.camera.top = 23
  sun.shadow.camera.far = 75
  sun.shadow.normalBias = 0.018
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  scene.add(sun)

  function house(x: number, z: number, width: number, height: number, timber = false) {
    const half = width / 2
    box(x, height / 2, z - 1.9, width, height, 3.8, timber ? plaster : brick, true)
    section([[-half, 0], [half, 0], [0, 2]], 3.8, timber ? plaster : brick, x, height, z - 3.8)
    for (const sign of [-1, 1]) {
      const panel = box(x + sign * half / 2, height + 1.01, z - 1.9,
        Math.hypot(half, 2) + 0.14, 0.13, 4.12, roof)
      panel.rotation.z = -sign * Math.atan2(2, half)
    }
    if (timber) {
      for (const dx of [-half + 0.12, 0, half - 0.12]) box(x + dx, height / 2, z + 0.035, 0.14, height, 0.10, oak)
      for (const y of [0.22, height * 0.5, height - 0.06]) box(x, y, z + 0.05, width, 0.14, 0.10, oak)
      for (const dx of [-half * 0.5, half * 0.5]) {
        box(x + dx, height * 0.75, z + 0.055, 0.12, height * 0.56, 0.10, oak).rotation.z = dx > 0 ? -0.57 : 0.57
      }
    }
    box(x, 0.98, z + 0.08, 0.83, 1.96, 0.10, dark)
    for (const dx of [-half * 0.5, half * 0.5]) {
      box(x + dx, height * 0.72, z + 0.09, 0.57, 0.78, 0.10, dark)
      box(x + dx, height * 0.72, z + 0.15, 0.035, 0.78, 0.03, oak)
      box(x + dx, height * 0.72, z + 0.15, 0.56, 0.045, 0.03, oak)
    }
  }

  for (const [index, x] of [-14.3, -10.7, -7.15, 8.3, 12.2, 15.4].entries()) {
    house(x, -12 + (index % 2) * 0.38, 3.15, 4.8 + (index % 3) * 0.62, index % 2 === 0)
  }
  for (const side of [-1, 1]) {
    for (let z = -6; z <= 14; z += 4) {
      box(side * 15, 2.9, z, 3.65, 5.8, 3.72, brick, true)
      const gable = section([[-1.86, 0], [1.86, 0], [0, 1.75]], 3.65, roof, side * 15 - 1.825, 5.8, z)
      gable.rotation.y = Math.PI / 2
      for (const dz of [-0.92, 0.72]) box(side * 13.12, 3.68, z + dz, 0.12, 0.99, 0.65, dark)
    }
  }

  // St. Marien silhouette behind the market frontage. Exterior detail is schematic.
  box(0, 4.4, -17.2, 11.0, 8.8, 4, brick)
  for (const x of [-2.15, 2.15]) {
    box(x, 7.55, -16.65, 2.85, 15.1, 2.95, brick)
    const spire = mesh(new THREE.ConeGeometry(2.05, 6.4, 4), copper, x, 18.05, -16.65)
    spire.rotation.y = Math.PI / 4
    box(x, 12.95, -15.12, 0.42, 2.33, 0.09, dark)
  }
  box(0.4, 2.35, -10.5, 11.3, 4.7, 3.4, brick, true, 'council')
  for (const x of [-4.45, -2.15, 0.15, 2.45, 4.75]) {
    section([[-0.76, 0], [0.76, 0], [0.76, 1.24], [0, 2.04], [-0.76, 1.24]], 0.14, dark, x, 0.015, -8.75)
    box(x, 3.2, -8.73, 0.58, 0.90, 0.14, dark)
    box(x, 5.29, -8.93, 1.1, 1.17, 0.28, brick)
  }

  for (const [index, x] of [-14, -10.2, -6.38, 6.38, 10.2, 14].entries()) {
    house(x, 22.4 + (index % 2) * 0.12, 3.8, 5.25 + (index % 3) * 0.54, index % 2 === 1)
  }
  // The rear lane has a visible town gate; its closed leaves are the boundary.
  box(0, 3.50, 20.7, 9.08, 1.72, 2.1, brick)
  for (const x of [-3.56, 3.56]) {
    box(x, 2.53, 20.7, 2.01, 5.06, 2.45, brick, true)
    box(x, 5.25, 20.7, 2.34, 0.42, 2.68, stone)
  }
  for (const side of [-1, 1]) {
    box(side * 1.37, 1.50, 20.24, 2.75, 3.0, 0.32, oak, true)
    for (const y of [0.57, 1.63, 2.66]) box(side * 1.37, y, 20.016, 2.74, 0.14, 0.08, dark)
    for (const offset of [-0.88, -0.43, 0.02, 0.47, 0.92]) box(side * 1.37 + offset, 1.51, 20.031, 0.025, 2.95, 0.025, dark)
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 3.8
    house(x, -17.1 - (Math.abs(i) % 2) * 2.6, 3.6, 5.1 + Math.abs(i % 3), i % 2 === 0)
  }
  // Short returns close sightlines down the outermost alleys.
  for (const side of [-1, 1]) {
    for (const z of [-15, 18.05]) box(side * 15, 2.55, z, 3.68, 5.1, 4.7, brick, true)
  }
  box(0, 2.65, -15.2, 27, 5.3, 0.8, brick, true)

  const caskGeometry = new THREE.LatheGeometry([
    [0.27, 0], [0.31, 0.055], [0.35, 0.31], [0.35, 0.44], [0.28, 0.70],
  ].map(([radius, y]) => new THREE.Vector2(radius, y)), 20)
  function barrel(x: number, z: number) {
    mesh(caskGeometry, oak, x, 0, z)
    for (const y of [0.135, 0.55]) mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.043, 20, 1, true), dark, x, y, z)
    mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.035, 20), oak, x, 0.681, z)
  }

  function stall(x: number, z: number, index: number, station?: keyof typeof stations) {
    box(x, 0.83, z, 2.65, 0.13, 1.12, oak, true, station)
    for (const dx of [-1.25, 1.25]) for (const dz of [-0.63, 0.63]) {
      box(x + dx, 1.10, z + dz, 0.095, 2.2 + (dz < 0 ? 0.26 : 0), 0.095, oak)
    }
    for (let strip = 0; strip < 7; strip++) {
      const canopy = box(x - 1.29 + strip * 0.43, 2.41, z, 0.44, 0.035, 1.60, canvasCloth[(strip + index) % 3])
      canopy.rotation.x = 0.22
      box(x - 1.29 + strip * 0.43, 2.17, z + 0.77, 0.44, 0.16, 0.033, canvasCloth[(strip + index) % 3])
    }
    for (let item = 0; item < 5; item++) {
      if (station === 'fish') {
        const fish = mesh(new THREE.SphereGeometry(1, 12, 8), copper, x - 0.93 + item * 0.44, 0.96, z)
        fish.scale.set(0.15, 0.041, 0.08)
        box(x - 1.09 + item * 0.44, 0.94, z, 0.09, 0.04, 0.095, copper).rotation.y = 0.7
      } else {
        box(x - 0.99 + item * 0.48, 0.96, z + (item % 2) * 0.26, 0.37, 0.11, 0.44, garments[(item + index) % 4])
      }
    }
    barrel(x - 1.72, z - 0.52)
  }
  stall(-4.65, 5.8, 0, 'cloth')
  stall(4.85, 5.55, 2, 'fish')
  stall(-6.15, -1.2, 1)
  stall(6.22, -1.1, 0)
  barrel(8, 5.35)
  barrel(8.65, 5.45)

  const tick = createMarketPeople(scene, solids, obstacles, garments, dark, oak)

  return {
    solids, obstacles,
    surfaces: [{ x: 0, z: 0, width: 27.4, depth: 42.4, height: 0 }],
    exhibits: {} as Record<string, THREE.Vector3>,
    displayBook() {},
    tick,
  }
}
