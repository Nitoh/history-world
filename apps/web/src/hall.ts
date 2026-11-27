import { createBuildingRenderer } from './rendering/buildings'
import * as THREE from 'three'
import { shelves, upperFloorHeight } from './shelves'
import woodColor from './textures/wood.webp'
import woodRelief from './textures/wood-normal.webp'
import floorColor from './textures/floor.webp'
import floorRelief from './textures/floor-normal.webp'
import globeColor from './textures/globe.webp'

interface Surface {
  x: number
  z: number
  width: number
  depth: number
  height: number
}

export function buildHall(scene: THREE.Scene, anisotropy: number, redraw: () => void) {
  const solids: THREE.Mesh[] = []
  const obstacles: THREE.Box3[] = []
  const exhibits: Record<string, THREE.Vector3> = {}
  const surfaces: Surface[] = []
  const batches = new Map<THREE.Material, THREE.Matrix4[]>()
  const block = new THREE.BoxGeometry()
  const stamp = new THREE.Object3D()
  let seed = 7283
  const random = () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }

  function texture(kind: 'stone' | 'rug') {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const ctx = canvas.getContext('2d')!
    const pixels = ctx.createImageData(256, 256)
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const grain = kind === 'stone'
          ? Math.sin(x * 0.06 + y * 0.042) * Math.sin(y * 0.075) * 17
          : (x % 3 === 0 || y % 3 === 0 ? -34 : 2)
        const brightness = 197 + grain - random() * 26
        const offset = (y * 256 + x) * 4
        pixels.data.set([brightness, brightness, brightness, 255], offset)
      }
    }
    ctx.putImageData(pixels, 0, 0)
    const result = new THREE.CanvasTexture(canvas)
    result.colorSpace = THREE.SRGBColorSpace
    result.anisotropy = anisotropy
    return result
  }

  function loadMap(url: string, color = true, repeatX = 1, repeatY = 1) {
    const map = new THREE.TextureLoader().load(url, redraw)
    map.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
    map.anisotropy = anisotropy
    map.wrapS = map.wrapT = THREE.RepeatWrapping
    map.repeat.set(repeatX, repeatY)
    return map
  }

  const woodMap = loadMap(woodColor)
  const woodNormal = loadMap(woodRelief, false)
  const stoneMap = texture('stone')
  const clothMap = texture('rug')
  const mat = (color: number, map?: THREE.Texture, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, map: map ?? null, roughness: metalness ? 0.46 : 0.86, metalness })
  const oak = mat(0x927b65, woodMap)
  const panel = mat(0x65574c, woodMap)
  const edge = mat(0xbb9a78, woodMap)
  for (const surface of [oak, panel, edge]) {
    surface.normalMap = woodNormal
    surface.normalScale.setScalar(0.43)
  }
  const floorboards = mat(0xd0b4a0, loadMap(floorColor, true, 6, 11))
  floorboards.normalMap = loadMap(floorRelief, false, 6, 11)
  floorboards.normalScale.setScalar(0.5)
  // Print the cartographic plate onto mottled paper before wrapping the sphere.
  const mapOfGlobe = new THREE.CanvasTexture(document.createElement('canvas'))
  new THREE.ImageLoader().load(globeColor, image => {
    const sheet = document.createElement('canvas')
    sheet.width = image.width
    sheet.height = image.height
    const ctx = sheet.getContext('2d')!
    ctx.drawImage(image, 0, 0)
    const plate = ctx.getImageData(0, 0, sheet.width, sheet.height)
    let state = 371
    for (let y = 0; y < sheet.height; y++) {
      for (let x = 0; x < sheet.width; x++) {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0
        const grain = (state / 4294967296 - 0.5) * 19
        const fibre = Math.sin(x * 0.013 + Math.sin(y * 0.021)) * Math.cos(y * 0.032) * 6
        const offset = (y * sheet.width + x) * 4
        for (let c = 0; c < 3; c++) plate.data[offset + c] += grain + fibre
      }
    }
    ctx.putImageData(plate, 0, 0)
    ctx.strokeStyle = 'rgba(72,47,25,0.38)'
    ctx.lineWidth = Math.max(1, sheet.width / 2300)
    ctx.beginPath()
    for (let n = 1; n < 24; n++) {
      const x = sheet.width * n / 24
      ctx.moveTo(x, 0)
      ctx.lineTo(x, sheet.height)
    }
    for (let n = 1; n < 12; n++) {
      const y = sheet.height * n / 12
      ctx.moveTo(0, y)
      ctx.lineTo(sheet.width, y)
    }
    ctx.stroke()
    mapOfGlobe.image = sheet
    mapOfGlobe.needsUpdate = true
    redraw()
  })
  mapOfGlobe.colorSpace = THREE.SRGBColorSpace
  mapOfGlobe.wrapS = THREE.RepeatWrapping
  mapOfGlobe.anisotropy = anisotropy
  mapOfGlobe.offset.x = 0.25
  const stone = mat(0x92806d, stoneMap)
  const plaster = mat(0xaca397, stoneMap)
  const stoneRelief = stoneMap.clone()
  stoneRelief.colorSpace = THREE.NoColorSpace
  stoneRelief.needsUpdate = true
  for (const surface of [stone, plaster]) {
    surface.bumpMap = stoneRelief
    surface.bumpScale = surface === stone ? 0.065 : 0.026
  }
  const brass = mat(0xc69a53, undefined, 0.48)
  const iron = mat(0x292826)
  const paper = mat(0xdfbf8c, stoneMap)
  const leather = mat(0x74352c, clothMap)
  const rug = mat(0x60332d, clothMap)
  const rugBorder = mat(0xab8150, clothMap)
  const flame = new THREE.MeshBasicMaterial({ color: 0xffcf7e })
  const blueGlass = new THREE.MeshBasicMaterial({ color: 0x799aaf })
  const spines = [0x873f30, 0x554c2e, 0x33504b, 0x8b7146, 0x543d45, 0x686056].map(color => mat(color, clothMap))
  const spineFaces = spines.map((material, index) => {
    const cover = document.createElement('canvas')
    cover.width = 256
    cover.height = 512
    const context = cover.getContext('2d')!
    context.fillStyle = '#' + material.color.getHexString()
    context.fillRect(0, 0, 256, 512)
    const patina = context.createLinearGradient(0, 0, 256, 0)
    patina.addColorStop(0, '#140c0a99')
    patina.addColorStop(0.38, '#e6bb7723')
    patina.addColorStop(1, '#140c0a90')
    context.fillStyle = patina
    context.fillRect(0, 0, 256, 512)
    context.strokeStyle = '#c3a66d'
    context.lineWidth = 5
    context.strokeRect(22, 49, 212, 414)
    for (const y of [83, 106, 408, 431]) {
      context.beginPath()
      context.moveTo(32, y)
      context.lineTo(224, y)
      context.stroke()
    }
    context.fillStyle = '#e1c994'
    context.textAlign = 'center'
    context.font = 'bold 55px Georgia'
    context.fillText(['I', 'II', 'III', 'IV', 'V', 'VI'][index], 128, 255)
    const map = new THREE.CanvasTexture(cover)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = anisotropy
    return mat(0xffffff, map)
  })

  function box(x: number, y: number, z: number, width: number, height: number, depth: number,
    material: THREE.Material, role?: string, turn = 0) {
    if (!role) {
      stamp.position.set(x, y, z)
      stamp.rotation.set(0, turn, 0)
      stamp.scale.set(width, height, depth)
      stamp.updateMatrix()
      if (!batches.has(material)) batches.set(material, [])
      batches.get(material)!.push(stamp.matrix.clone())
      return
    }
    const mesh = new THREE.Mesh(block, material)
    mesh.position.set(x, y, z)
    mesh.rotation.y = turn
    mesh.scale.set(width, height, depth)
    mesh.castShadow = true
    mesh.receiveShadow = true
    scene.add(mesh)
    if (role === 'solid' || role === 'basement-gate' || role.startsWith('shelf-')) obstacles.push(new THREE.Box3().setFromObject(mesh))
    if (role !== 'solid') mesh.userData.exhibitId = role
    solids.push(mesh)
  }

  function floor(x: number, z: number, width: number, depth: number, height: number) {
    surfaces.push({ x, z, width, depth, height })
    box(x, height - 0.12, z, width, 0.24, depth, oak)
  }

  function bookshelf(side: number, z: number, y: number) {
    const x = side * 7.25
    const shelf = shelves.find(item => item.side === side && item.z === z && item.height === y)
    const id = shelf ? 'shelf-' + shelf.id : 'solid'
    box(x, y + 1.42, z, 0.95, 2.84, 2.72, panel, id)
    if (shelf) {
      const front = x - side * 0.62
      exhibits[id] = new THREE.Vector3(front, y + 1.66, z)
      const sign = document.createElement('canvas')
      sign.width = 768
      sign.height = 144
      const ctx = sign.getContext('2d')!
      ctx.fillStyle = '#29201a'
      ctx.fillRect(0, 0, sign.width, sign.height)
      ctx.strokeStyle = '#bc9b5e'
      ctx.lineWidth = 6
      ctx.strokeRect(9, 9, sign.width - 18, sign.height - 18)
      ctx.fillStyle = '#f0d9a3'
      ctx.font = 'bold 52px Georgia'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(shelf.title, sign.width / 2, sign.height / 2, sign.width - 45)
      const map = new THREE.CanvasTexture(sign)
      map.colorSpace = THREE.SRGBColorSpace
      map.anisotropy = anisotropy
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 0.36),
        new THREE.MeshBasicMaterial({ map }))
      plaque.position.set(front - side * 0.15, y + 2.83, z)
      plaque.rotation.y = -side * Math.PI / 2
      scene.add(plaque)
    }
    if (side < 0 && y === 0 && (z === 5 || z === 10)) {
      // Set the two reading-nook cabinets apart from the plainer archive shelves.
      for (const end of [-1, 1]) {
        const facing = x + 0.46
        const postZ = z + end * 1.31
        box(facing, 1.36, postZ, 0.13, 2.56, 0.16, oak)
        for (const trimY of [0.15, 2.54, 2.64]) box(facing + 0.03, trimY, postZ, 0.21, 0.075, 0.24, edge)
      }
      box(x + 0.44, 2.97, z, 0.26, 0.105, 2.96, panel)
      box(x + 0.50, 3.04, z, 0.32, 0.054, 3.02, edge)
    }
    for (const offset of [-1.4, 1.4]) {
      box(x - side * 0.38, y + 1.46, z + offset, 0.43, 2.92, 0.13, edge)
    }
    for (let shelf = 0; shelf < 5; shelf++) {
      const level = y + 0.28 + shelf * 0.49
      box(x - side * 0.31, level, z, 0.72, 0.075, 2.85, edge)
      let cursor = z - 1.28
      while (cursor < z + 1.15) {
        const width = 0.065 + random() * 0.12
        const height = 0.23 + random() * 0.15
        const front = x - side * (0.48 + random() * 0.1)
        const variant = Math.floor(random() * spines.length)
        const y = level + 0.04 + height / 2
        box(front, y, cursor, 0.21, height, width, spines[variant])
        box(front - side * 0.106, y, cursor, 0.016, height, width * 0.96, spineFaces[variant])
        box(front + side * 0.035, y + height / 2 - 0.002, cursor, 0.121, 0.014, width * 0.73, paper)
        cursor += width + random() * 0.049
      }
    }
    box(x - side * 0.25, y + 2.83, z, 0.89, 0.15, 2.95, edge)
  }

  function arch(radius: number, rise: number, thickness: number, depth: number,
    x: number, y: number, z: number, material: THREE.Material, turn = 0) {
    const shape = new THREE.Shape()
    shape.moveTo(radius + thickness, 0)
    shape.absellipse(0, 0, radius + thickness, rise + thickness, 0, Math.PI, false)
    shape.lineTo(-radius, 0)
    shape.absellipse(0, 0, radius, rise, Math.PI, 0, true)
    shape.closePath()
    const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 30 }), material)
    mesh.position.set(x, y, z)
    mesh.rotation.y = turn
    scene.add(mesh)
  }

  const addedClearance = upperFloorHeight - 3.12

  function rail(x: number, z: number, length: number, across = false) {
    const point = (offset: number) => [x + (across ? offset : 0), z + (across ? 0 : offset)] as const
    box(x, 4.08 + addedClearance, z, across ? length : 0.12, 0.12, across ? 0.12 : length, edge, 'solid')
    box(x, 3.34 + addedClearance, z, across ? length : 0.10, 0.085, across ? 0.10 : length, panel)
    const count = Math.ceil(length / 0.32)
    for (let n = 0; n <= count; n++) {
      const [px, pz] = point(-length / 2 + n * length / count)
      box(px, 3.68 + addedClearance, pz, 0.045, 0.76, 0.045, iron)
    }
  }

  scene.background = new THREE.Color(0x252020)
  scene.fog = new THREE.FogExp2(0x302720, 0.026)
  function finishedFloor(x: number, z: number, width: number, depth: number, height: number) {
    floor(x, z, width, depth, height)
    const geometry = new THREE.PlaneGeometry(width, depth)
    const uv = geometry.getAttribute('uv')
    for (let index = 0; index < uv.count; index++) {
      uv.setXY(index, (x + (uv.getX(index) - 0.5) * width + 8) / 16,
        (15 - z + (uv.getY(index) - 0.5) * depth) / 30)
    }
    const boards = new THREE.Mesh(geometry, floorboards)
    boards.rotation.x = -Math.PI / 2
    boards.position.set(x, height + 0.002, z)
    boards.receiveShadow = true
    scene.add(boards)
  }

  const basement = { x: -4.55, width: 2.35, front: 11.53, back: 14.86 }
  const basementLeft = basement.x - basement.width / 2
  const basementRight = basement.x + basement.width / 2
  finishedFloor(0, (basement.front - 15) / 2, 16, basement.front + 15, 0)
  finishedFloor((basementLeft - 8) / 2, (basement.front + 15) / 2, basementLeft + 8, 15 - basement.front, 0)
  finishedFloor((basementRight + 8) / 2, (basement.front + 15) / 2, 8 - basementRight, 15 - basement.front, 0)
  finishedFloor(basement.x, (basement.back + 15) / 2, basement.width, 15 - basement.back, 0)
  box(0, 0.027, -1.3, 3.15, 0.031, 24.1, rug)
  for (const x of [-1.48, 1.48]) {
    box(x, 0.044, -1.3, 0.075, 0.008, 23.85, rugBorder)
    box(x * 0.93, 0.044, -1.3, 0.027, 0.008, 23.85, rugBorder)
  }
  for (const z of [-13.18, 10.58]) box(0, 0.044, z, 3.04, 0.008, 0.075, rugBorder)

  for (const x of [-8, 8]) box(x, (7.1 + addedClearance) / 2, 0, 0.32, 7.1 + addedClearance, 30, plaster, 'solid')
  for (const z of [-15, 15]) box(0, (11 + addedClearance) / 2, z, 16, 11 + addedClearance, 0.32, stone, 'solid')
  box(0, 10.65 + addedClearance, 0, 16.3, 0.25, 30, panel)
  // The barrel vault is a textured canopy underneath the roof.
  const vault = new THREE.Mesh(new THREE.CylinderGeometry(8.1, 8.1, 30, 48, 1, true, 0, Math.PI),
    mat(0x8f8174, stoneMap))
  vault.geometry.rotateY(-Math.PI / 2)
  vault.geometry.rotateX(-Math.PI / 2)
  vault.geometry.scale(1, 0.42, 1)
  vault.material.side = THREE.DoubleSide
  vault.position.set(0, 6.9 + addedClearance, 0)
  scene.add(vault)
  for (const z of [-13.5, -8.5, -3.5, 1.5, 6.5, 11.5]) {
    arch(7.75, 3.1, 0.28, 0.3, 0, 6.92 + addedClearance, z < 1 ? z + 2.5 : z, edge)
    for (const side of [-1, 1]) {
      const postHeight = z < 1 ? upperFloorHeight : 6.8 + addedClearance
      box(side * 7.78, postHeight / 2, z, 0.35, postHeight, 0.44, panel, 'solid')
      if (z >= 1) box(side * 7.72, 6.68 + addedClearance, z, 0.45, 0.25, 0.72, edge)
    }
  }

  // A true upper room over the rear half of the hall. The open strip in
  // front of it keeps the stair landing in view and leaves the entry tall.
  const upper = { front: 2.02, back: -14.85, height: upperFloorHeight, width: 15.88 }
  finishedFloor(0, (upper.front + upper.back) / 2, upper.width, upper.front - upper.back, upper.height)
  box(0, 2.94 + addedClearance, upper.front, upper.width, 0.36, 0.22, panel)
  box(0, 2.81 + addedClearance, upper.front + 0.08, upper.width, 0.075, 0.23, edge)
  rail(-1.29, upper.front, 13.22, true)
  for (const z of [-12.9, -10.4, -7.9, -5.4, -2.9, -0.4, 1.8]) {
    box(0, 2.78 + addedClearance, z, upper.width, 0.19, 0.23, oak)
    box(0, 2.675 + addedClearance, z, upper.width, 0.045, 0.28, edge)
  }
  for (const x of [-4.05, 4.05]) {
    for (const z of [-10.6, -4.5, 1.74]) {
      box(x, (2.80 + addedClearance) / 2, z, 0.34, 2.80 + addedClearance, 0.34, oak, 'solid')
      box(x, 0.14, z, 0.54, 0.28, 0.54, stone, 'solid')
      box(x, 2.67 + addedClearance, z, 0.6, 0.25, 0.6, edge)
    }
  }
  for (let section = -4; section <= 4; section++) {
    const x = section * 1.7
    box(x, 3.67 + addedClearance, -14.76, 1.62, 1.1, 0.11, panel)
    box(x, 3.68 + addedClearance, -14.68, 1.31, 0.77, 0.08, oak)
    box(x, 3.68 + addedClearance, -14.62, 1.21, 0.67, 0.06, panel)
  }
  box(0, 4.24 + addedClearance, -14.63, 15.4, 0.11, 0.22, edge)
  for (const x of [-4.55, 0, 4.55]) {
    const opening = new THREE.Shape()
    opening.moveTo(-0.66, 0)
    opening.lineTo(0.66, 0)
    opening.lineTo(0.66, 1.43)
    opening.absellipse(0, 1.43, 0.66, 0.54, 0, Math.PI, false)
    opening.closePath()
    const glazing = new THREE.Mesh(new THREE.ShapeGeometry(opening, 30), blueGlass)
    glazing.position.set(x, 4.93 + addedClearance, -14.72)
    scene.add(glazing)
    arch(0.66, 0.54, 0.14, 0.18, x, 6.36 + addedClearance, -14.77, stone)
    for (const side of [-1, 1]) box(x + side * 0.72, 5.64 + addedClearance, -14.69, 0.15, 1.44, 0.20, stone)
    for (const offset of [-0.34, 0, 0.34]) box(x + offset, 5.65, -14.58, 0.034, 1.44, 0.05, iron)
    for (const y of [5.28, 5.64 + addedClearance, 6, 6.36]) box(x, y + addedClearance, -14.58, 1.36, 0.03, 0.05, iron)
    box(x, 4.88 + addedClearance, -14.62, 1.75, 0.13, 0.33, stone)
  }
  // Keep the rear central bay unobstructed as a landing for a future stair.
  for (const x of [-2.5, 2.5]) {
    box(x, 3.57 + addedClearance, -4.6, 0.9, 0.9, 2.25, oak, 'solid')
    box(x, 4.04 + addedClearance, -4.6, 1.02, 0.065, 2.4, edge, 'solid')
    for (const z of [-5.27, -4.49, -3.93]) {
      box(x, 4.12 + addedClearance, z, 0.28, 0.085, 0.37, spines[Math.floor(random() * spines.length)])
      box(x, 4.17 + addedClearance, z, 0.23, 0.024, 0.31, paper)
    }
  }
  const stepCount = 21
  const tread = (8.42 - upper.front) / stepCount
  for (let step = 0; step < stepCount; step++) {
    const height = (step + 1) * upper.height / stepCount
    const z = 8.42 - (step + 0.5) * tread
    floor(6.58, z, 2.4, tread + 0.002, height)
    box(6.58, height - 0.19, z, 2.4, 0.24, tread - 0.01, panel)
    box(6.58, height - 0.035, z + tread / 2 - 0.015, 2.42, 0.065, 0.046, edge)
    box(5.38, height + 0.4, z, 0.045, 0.8, 0.045, iron)
    box(5.38, height + 0.82, z, 0.11, 0.1, tread + 0.02, edge)
  }

  for (const side of [-1, 1]) {
    for (const z of [-11, -6, -1]) {
      bookshelf(side, z, 0)
      bookshelf(side, z, upper.height)
    }
    if (side < 0) {
      bookshelf(side, 5, 0)
      bookshelf(side, 10, 0)
    }
    // Tall first-floor windows with stone surrounds and leaded panes.
    for (const z of [-13.55, -8.5, -3.5, 4.05, 9.05]) {
      const x = side * 7.81
      const turn = side * -Math.PI / 2
      box(x, 6.28 + addedClearance, z, 0.06, 1.71, 1.38, blueGlass)
      const fan = new THREE.Shape()
      fan.moveTo(0.69, 0)
      fan.absellipse(0, 0, 0.69, 0.55, 0, Math.PI, false)
      fan.closePath()
      const fanlight = new THREE.Mesh(new THREE.ShapeGeometry(fan, 24), blueGlass)
      fanlight.rotation.y = turn
      fanlight.position.set(x - side * 0.012, 7.04 + addedClearance, z)
      scene.add(fanlight)
      arch(0.69, 0.55, 0.14, 0.14, x, 7.04 + addedClearance, z, stone, turn)
      for (const inset of [-0.55, 0, 0.55]) box(x - side * 0.055, 6.28 + addedClearance, z + inset, 0.045, 1.72, 0.035, iron)
      for (const y of [5.43, 6.25, 7.04]) box(x - side * 0.076, y + addedClearance, z, 0.075, 0.058, 1.44, iron)
      box(x - side * 0.11, 5.36 + addedClearance, z, 0.22, 0.13, 1.57, stone)
    }
  }
  const architecture = createBuildingRenderer({
    masonry: stone, plaster, timber: oak, stone, tile: panel, recess: panel,
  })
  for (const x of [-2.8, 0, 2.8]) {
    box(x, 1.44, -14.74, 1.93, 2.88, 0.18, panel, 'solid')
    architecture.opening(scene, { x, bottom: 0.018, z: -14.61, width: 1.72, height: 2.99, door: true })
    for (const y of [0.49, 1.91]) architecture.box(scene, edge, x, y, -14.55, 1.65, 0.062, 0.072, 0.016)
    architecture.box(scene, brass, x + 0.41, 1.19, -14.47, 0.082, 0.105, 0.085, 0.019)
  }

  const gateId = 'basement-gate'
  const gateZ = basement.front + 0.015
  exhibits[gateId] = new THREE.Vector3(basement.x, 1.14, gateZ)
  for (let step = 0; step < 9; step++) {
    const y = -(step + 1) * 0.185
    const z = basement.front + 0.184 + step * 0.37
    box(basement.x, y - 0.14, z, basement.width, 0.28, 0.37, stone)
    box(basement.x, y - 0.019, z - 0.164, basement.width, 0.042, 0.063, plaster)
  }
  for (const x of [basementLeft, basementRight]) {
    box(x, -0.82, (basement.front + basement.back) / 2, 0.14, 1.65, 3.33, stone)
    box(x, 0.55, (basement.front + basement.back) / 2, 0.14, 1.10, 3.33, iron, 'solid')
    box(x, 1.105, (basement.front + basement.back) / 2, 0.21, 0.11, 3.48, oak)
  }
  box(basement.x, 0.55, basement.back, basement.width, 1.10, 0.14, panel, 'solid')
  for (let n = 0; n <= 12; n++) {
    box(basementLeft + n * basement.width / 12, 0.72, gateZ, 0.055, 1.44, 0.07, iron)
  }
  for (const y of [0.11, 0.785, 1.39]) box(basement.x, y, gateZ, basement.width, 0.087, 0.07, iron, gateId)
  // The collision box spans the openings between the grille bars.
  obstacles.push(new THREE.Box3(
    new THREE.Vector3(basementLeft, 0, gateZ - 0.05),
    new THREE.Vector3(basementRight, 1.45, gateZ + 0.05)))
  box(basement.x, 1.12, gateZ - 0.055, 1.42, 0.36, 0.07, edge, gateId)
  const notice = document.createElement('canvas')
  notice.width = 1024
  notice.height = 256
  const noticeContext = notice.getContext('2d')!
  noticeContext.fillStyle = '#30251c'
  noticeContext.fillRect(0, 0, 1024, 256)
  noticeContext.strokeStyle = '#c5a375'
  noticeContext.lineWidth = 9
  noticeContext.strokeRect(18, 18, 988, 220)
  noticeContext.textAlign = 'center'
  noticeContext.fillStyle = '#ffedcc'
  noticeContext.font = 'bold 78px Georgia'
  noticeContext.fillText('Keller', 512, 111)
  noticeContext.font = '44px Georgia'
  noticeContext.fillText('Noch nicht freigeschaltet', 512, 191)
  const noticeMap = new THREE.CanvasTexture(notice)
  noticeMap.colorSpace = THREE.SRGBColorSpace
  noticeMap.anisotropy = anisotropy
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.37, 0.324),
    new THREE.MeshBasicMaterial({ map: noticeMap, side: THREE.DoubleSide }))
  sign.rotation.y = Math.PI
  sign.position.set(basement.x, 1.12, gateZ - 0.094)
  scene.add(sign)
  const cellarLight = new THREE.PointLight(0xf6ac68, 14, 4)
  cellarLight.position.set(basement.x, 0.04, basement.back - 0.28)
  scene.add(cellarLight)

  function lamp(x: number, y: number, z: number, intensity: number) {
    box(x, y, z, 0.14, 0.24, 0.14, flame)
    box(x, y - 0.15, z, 0.23, 0.085, 0.23, brass)
    box(x, y + 0.14, z, 0.22, 0.065, 0.22, brass)
    const light = new THREE.PointLight(0xffb564, intensity, 11, 2)
    light.position.set(x, y, z)
    scene.add(light)
  }

  for (const z of [-9.8, -3.8, 2.2, 8.2]) {
    if (z < 2) lamp(0, 2.49 + addedClearance, z, 31)
    box(0, 7.28 + addedClearance, z, 0.05, 3.48, 0.05, iron)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.89, 0.035, 8, 40), brass)
    ring.rotation.x = Math.PI / 2
    ring.position.set(0, 5.56 + addedClearance, z)
    scene.add(ring)
    for (let n = 0; n < 8; n++) {
      const angle = n * Math.PI / 4
      box(Math.cos(angle) * 0.86, 5.68 + addedClearance, z + Math.sin(angle) * 0.86, 0.087, 0.2, 0.087, flame)
    }
    lamp(0, 5.58 + addedClearance, z, 75)
  }
  scene.add(new THREE.HemisphereLight(0xd1dbe1, 0x7e5b47, 1.15))
  const upperLight = new THREE.SpotLight(0xcbdcf0, 265, 18, 0.69, 0.7, 2)
  upperLight.position.set(-7.2, 6.65 + addedClearance, -5.6)
  upperLight.target.position.set(1, upper.height + 0.03, -7.5)
  scene.add(upperLight, upperLight.target)
  const daylight = new THREE.DirectionalLight(0xb0c9e6, 0.82)
  daylight.position.set(-5, 8, -5)
  scene.add(daylight)

  // Reading nook between the new-works and frequently-read cabinets.
  const nook = { x: -7.78, z: 7.48 }
  const glazing = document.createElement('canvas')
  glazing.width = 256
  glazing.height = 512
  const glass = glazing.getContext('2d')!
  const sky = glass.createLinearGradient(0, 0, 145, 512)
  sky.addColorStop(0, '#9bb1bd')
  sky.addColorStop(0.52, '#f6e6c9')
  sky.addColorStop(1, '#bcbaaa')
  glass.fillStyle = sky
  glass.fillRect(0, 0, 256, 512)
  for (let row = -1; row < 18; row++) {
    for (let col = -1; col < 9; col++) {
      const u = col * 36 + (row % 2) * 18
      const v = row * 32
      glass.beginPath()
      glass.moveTo(u, v - 32)
      glass.lineTo(u + 18, v)
      glass.lineTo(u, v + 32)
      glass.lineTo(u - 18, v)
      glass.closePath()
      glass.fillStyle = random() > 0.5 ? '#9ea59618' : '#ffffff28'
      glass.fill()
      glass.strokeStyle = '#675f5060'
      glass.stroke()
    }
  }
  const paneMap = new THREE.CanvasTexture(glazing)
  paneMap.colorSpace = THREE.SRGBColorSpace
  const pane = new THREE.MeshBasicMaterial({ map: paneMap })
  box(nook.x, 2.32, nook.z, 0.035, 2.75, 1.57, pane)
  const crown = new THREE.Shape()
  crown.absellipse(0, 0, 0.79, 0.66, 0, Math.PI, false)
  crown.closePath()
  const crownMesh = new THREE.Mesh(new THREE.ShapeGeometry(crown), new THREE.MeshBasicMaterial({color: 0xe3dbc4}))
  crownMesh.rotation.y = Math.PI / 2
  crownMesh.position.set(nook.x + 0.02, 3.69, nook.z)
  scene.add(crownMesh)
  arch(0.79, 0.66, 0.15, 0.18, nook.x, 3.69, nook.z, stone, Math.PI / 2)
  for (const z of [-0.79, -0.27, 0.27, 0.79]) box(nook.x + 0.04, 2.32, nook.z + z, 0.10, 2.77, 0.048, panel)
  for (const y of [0.96, 1.87, 2.78, 3.69]) box(nook.x + 0.045, y, nook.z, 0.11, 0.045, 1.60, panel)
  box(nook.x + 0.08, 0.93, nook.z, 0.35, 0.11, 1.91, stone)
  const nookLight = new THREE.SpotLight(0xcad8ea, 180, 8.5, 0.63, 0.75, 2)
  nookLight.position.set(-7.39, 3.13, 7.45)
  nookLight.target.position.set(-4.75, 0.45, 7.64)
  scene.add(nookLight, nookLight.target)
  nookLight.castShadow = true
  nookLight.shadow.mapSize.set(1024, 1024)
  nookLight.shadow.normalBias = 0.012
  nookLight.shadow.autoUpdate = false
  nookLight.shadow.needsUpdate = true

  const readingLight = new THREE.SpotLight(0xf9e0ba, 590, 17, 0.48, 0.48, 2)
  readingLight.position.set(-7, 6.3, 3.7)
  readingLight.target.position.set(-0.5, 0.5, -0.9)
  readingLight.castShadow = true
  readingLight.shadow.mapSize.set(2048, 2048)
  readingLight.shadow.normalBias = 0.025
  readingLight.shadow.bias = -0.00018
  readingLight.shadow.autoUpdate = false
  readingLight.shadow.needsUpdate = true
  scene.add(readingLight, readingLight.target)

  const legProfile = [
    [0, 0], [0.105, 0], [0.11, 0.065], [0.067, 0.11], [0.057, 0.22],
    [0.083, 0.34], [0.092, 0.47], [0.062, 0.61], [0.09, 0.67],
    [0.10, 0.75], [0.10, 0.95], [0, 0.95],
  ].map(([radius, y]) => new THREE.Vector2(radius, y))
  const legGeometry = new THREE.LatheGeometry(legProfile, 24)
  const globeX = -6.32
  const globeZ = nook.z
  for (const [x, tableZ] of [[-2.43, 0.4], [globeX, globeZ]]) {
    for (const dx of [-0.59, 0.59]) {
      for (const dz of [-0.37, 0.37]) {
        const leg = new THREE.Mesh(legGeometry, panel)
        leg.position.set(x + dx, 0, tableZ + dz)
        leg.castShadow = true
        leg.receiveShadow = true
        scene.add(leg)
      }
    }
    box(x, 0.95, tableZ, 1.35, 0.22, 0.86, oak, 'solid')
    box(x, 1.056, tableZ, 1.52, 0.065, 1.03, panel, 'solid')
    box(x, 1.101, tableZ, 1.58, 0.037, 1.09, edge, 'solid')
    box(x, 1.128, tableZ, 1.61, 0.024, 1.13, panel, 'solid')
    box(x, 0.95, tableZ + 0.451, 1.29, 0.085, 0.031, edge)
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 8, 20), brass)
    handle.position.set(x, 0.935, tableZ + 0.48)
    scene.add(handle)
  }

  for (const [x, id] of [[-2.43, 'catalog-book'], [globeX, 'orientation-globe']] as const) {
    const z = id === 'catalog-book' ? 0.4 : globeZ
    box(x, 1.16, z, 1.10, 0.035, 0.89, rug)
    if (id === 'catalog-book') {
      lamp(x, 2.54, z - 0.59, 22)
      const stemBottom = 2.67
      const stemTop = upper.height - 0.24
      box(x, (stemTop + stemBottom) / 2, z - 0.59, 0.05, stemTop - stemBottom, 0.05, iron)
    }
    if (id === 'catalog-book') {
      box(x, 1.21, z, 0.69, 0.045, 0.56, leather, id)
      box(x, 1.28, z, 0.63, 0.11, 0.51, paper, id)
      box(x, 1.35, z, 0.69, 0.037, 0.56, leather, id)
      for (const dx of [-0.27, 0.27]) {
        for (const dz of [-0.21, 0.21]) box(x + dx, 1.374, z + dz, 0.075, 0.017, 0.075, brass, id)
      }
      exhibits[id] = new THREE.Vector3(x, 1.32, z)
    } else {
      const varnish = new THREE.MeshPhysicalMaterial({map: mapOfGlobe, color: 0xf3d2a0,
        roughness: 0.53, clearcoat: 0.28, clearcoatRoughness: 0.35})
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.38, 96, 64), varnish)
      globe.name = 'archive-globe-sphere'
      globe.rotation.z = 0.41
      globe.position.set(x, 1.79, z)
      globe.rotation.y = Math.PI * 0.12
      globe.castShadow = true
      globe.receiveShadow = true
      globe.userData.exhibitId = id
      scene.add(globe)
      solids.push(globe)
      exhibits[id] = globe.position.clone()
      const rings = [0, Math.PI / 2]
      for (const tilt of rings) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.405, 0.012, 12, 96), brass)
        ring.rotation.set(tilt, tilt / 2, 0.41)
        ring.castShadow = true
        ring.position.copy(globe.position)
        ring.userData.exhibitId = id
        scene.add(ring)
        solids.push(ring)
      }
      // Fine divisions on the stationary horizon circle.
      for (let i = 0; i < 120; i++) {
        const angle = i * Math.PI / 60
        box(x + 0.405 * Math.sin(angle), globe.position.y + 0.011,
          z + 0.405 * Math.cos(angle), 0.003, 0.003, i % 5 ? 0.010 : 0.023, iron, undefined, angle)
      }
      for (let i = 0; i < 3; i++) {
        const y = 1.15 + i * 0.052
        const turn = 0.12 - i * 0.09
        const cover = spines[(i + 1) % spines.length]
        for (const dy of [0, 0.045]) box(x + 0.57, y + dy, z + 0.10, 0.34, 0.009, 0.43, cover, undefined, turn)
        box(x + 0.57, y + 0.022, z + 0.10, 0.325, 0.041, 0.412, paper, undefined, turn)
      }
      const stand = new THREE.Mesh(new THREE.LatheGeometry([
        [0, 0], [0.18, 0], [0.18, 0.026], [0.152, 0.042], [0.104, 0.055],
        [0.066, 0.095], [0.066, 0.143], [0.115, 0.16], [0.115, 0.175], [0, 0.175],
      ].map(([radius, y]) => new THREE.Vector2(radius, y)), 40), brass)
      stand.scale.y = 1.40
      stand.position.set(x, 1.171, z)
      stand.userData.exhibitId = id
      stand.castShadow = true
      stand.receiveShadow = true
      scene.add(stand)
      solids.push(stand)
    }
  }

  const closedBook = solids.filter(mesh => mesh.userData.exhibitId === 'catalog-book')
  const openBook = new THREE.Group()
  openBook.position.set(-2.43, 1.18, 0.4)
  openBook.visible = false
  scene.add(openBook)
  function leaf(parent: THREE.Object3D, x: number, y: number, width: number, height: number,
    depth: number, material: THREE.Material, z = 0) {
    const mesh = new THREE.Mesh(block, material)
    mesh.position.set(x, y, z)
    mesh.scale.set(width, height, depth)
    parent.add(mesh)
  }

  const ink = mat(0x806248)
  for (const side of [-1, 1]) {
    const folio = new THREE.Group()
    folio.rotation.z = side * -0.12
    openBook.add(folio)
    leaf(folio, side * 0.239, 0.058, 0.50, 0.047, 0.57, leather)
    leaf(folio, side * 0.228, 0.11, 0.46, 0.067, 0.53, paper)
    for (let line = 0; line < 11; line++) {
      leaf(folio, side * 0.228, 0.145, line === 0 ? 0.21 : 0.32 - (line % 4) * 0.019,
        0.002, line === 0 ? 0.015 : 0.006, ink, -0.181 + line * 0.035)
    }
  }
  const turnLeaf = new THREE.Group()
  turnLeaf.position.y = 0.15
  turnLeaf.visible = false
  leaf(turnLeaf, 0.222, 0, 0.444, 0.009, 0.51, paper)
  openBook.add(turnLeaf)

  function displayBook(open: boolean, leafAngle?: number) {
    for (const mesh of closedBook) mesh.visible = !open
    openBook.visible = open
    turnLeaf.visible = leafAngle !== undefined
    turnLeaf.rotation.z = leafAngle ?? 0
  }

  for (const [material, matrices] of batches) {
    const mesh = new THREE.InstancedMesh(block, material, matrices.length)
    matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix))
    mesh.receiveShadow = true
    scene.add(mesh)
  }

  return { solids, obstacles, surfaces, exhibits, displayBook }
}
