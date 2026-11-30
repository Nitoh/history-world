import { buildConventWing } from './convent-wing'
import { makeTilePavement } from './tile-pavement'
import * as THREE from 'three'

type Materials = Record<'brick' | 'stone' | 'oak' | 'roof' | 'cobble' | 'plaster' | 'dark', THREE.Material>

export function buildMonastery(scene: THREE.Scene, targets: THREE.Mesh[], obstacles: THREE.Box3[], materials: Materials) {
  const z = 13.5
  const tiles = makeTilePavement()
  const floor = .84
  const surfaces: { x: number; z: number; width: number; depth: number; height: number }[] = []
  const block = new THREE.BoxGeometry()
  function piece(geometry: THREE.BufferGeometry, material: keyof Materials, x: number, y: number, across: number) {
    const mesh = new THREE.Mesh(geometry, materials[material])
    mesh.position.set(x, y, z + across)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }

  function box(material: keyof Materials, x: number, y: number, across: number, length: number, height: number, width: number, wall = false) {
    const mesh = piece(block, material, x, y, across)
    mesh.scale.set(length, height, width)
    if (material === 'brick' || material === 'roof' || material === 'oak') {
      mesh.geometry = block.clone()
      const uv = mesh.geometry.getAttribute('uv')
      const tex = (materials[material] as THREE.MeshStandardMaterial).map
      const tile = material === 'oak' ? 1.65 : 2.4
      for (let i=0;i<uv.count;i++) {
        const face = Math.floor(i/4)
        const spanX = face<2 ? width : length
        const spanY = face===2 || face===3 ? width : height
        uv.setXY(i, uv.getX(i)*spanX/(tile*(tex?.repeat.x ?? 1)), uv.getY(i)*spanY/(tile*(tex?.repeat.y ?? 1)))
      }
    }
    if (wall) {
      obstacles.push(new THREE.Box3().setFromObject(mesh))
      targets.push(mesh)
    }
    return mesh
  }

  function paving(x: number, across: number, length: number, width: number, height: number, material: keyof Materials = 'stone') {
    const slab = box(material, x, height - .12, across, length, .24, width)
    if (height > 0 && material === 'stone') {
      slab.material = tiles
      slab.geometry = block.clone()
      const uv = slab.geometry.getAttribute('uv')
      for (let i = 8; i < 12; i++) uv.setXY(i, uv.getX(i) * length / 2.4, uv.getY(i) * width / 2.4)
    }
    if (material === 'cobble') {
      slab.geometry = block.clone()
      const vertices = slab.geometry.getAttribute('position')
      const uv = slab.geometry.getAttribute('uv')
      for (let i = 8; i < 12; i++) {
        const worldX = x + vertices.getX(i) * length
        const worldZ = z + across + vertices.getZ(i) * width
        uv.setXY(i, (worldX + 21.5) / 43, (31.5 - worldZ) / 51)
      }
    }
    surfaces.push({ x, z: z + across, width: length, depth: width, height })
  }

  // Four 21 cm risers, each with a separate walk surface.
  surfaces.push({ x: 20.47, z, width: 2.08, depth: 4.6, height: 0 })
  paving(26.675, 0, 10.35, 4.6, 0, 'cobble')

  for (let step = 1; step <= 4; step++) {
    paving(32.15 + (step - 1) * .60, 0, .60, 6.9 - step * .16, step * .21)
  }
  paving(34.80, 0, 1.10, 6.25, floor)
  paving(40.75, 0, 10.8, 8.8, floor)


  function arch(x: number, across: number, base: number, half: number, spring: number, rise: number, thickness: number, material: keyof Materials) {
    const points: THREE.Vector3[] = []
    points.push(new THREE.Vector3(x, base, z + across - half))
    for (let i = 0; i <= 24; i++) {
      const t = i / 24
      const horizontal = (2 * t - 1) * half
      points.push(new THREE.Vector3(x, base + spring + rise * (1 - (Math.abs(2 * t - 1) ** 1.5)), z + across + horizontal))
    }
    points.push(new THREE.Vector3(x, base, z + across + half))
    const path = new THREE.CatmullRomCurve3(points, false, 'centripetal')
    piece(new THREE.TubeGeometry(path, 54, thickness, 8), material, 0, 0, -z)
  }

  function portalWall(x: number, depth: number, half: number, spring: number, rise: number, height: number) {
    const opening = new THREE.Shape()
    opening.moveTo(-4.64, floor)
    opening.lineTo(-half, floor)
    for (let i = 0; i <= 24; i++) {
      const across = i / 12 - 1
      opening.lineTo(across * half, floor + spring + rise * (1 - Math.abs(across) ** 1.5))
    }
    opening.lineTo(half, floor)
    opening.lineTo(4.64, floor)
    opening.lineTo(4.64, height)
    opening.lineTo(-4.64, height)
    opening.closePath()
    piece(new THREE.ExtrudeGeometry(opening, { depth, bevelEnabled: false }),
      'brick', x, 0, 0).rotation.y = -Math.PI / 2
  }

  // The portal is open through the actual wall, with stepped masonry reveals.
  for (const face of [35.55, 36, 36.46]) {
    const tier = (face - 35.55) * .24
    arch(face, 0, floor, 1.77 - tier, 2.62, 1.51 - tier, .17, 'brick')
    arch(face - .06, 0, floor, 1.91 - tier, 2.70, 1.50, .065, 'stone')
  }
  for (const side of [-1, 1]) {
    box('brick', 36, 3.04, side * 3.2, 1.12, 4.45, 2.83, true)
    box('stone', 35.35, 1.12, side * 3.25, .28, .55, 2.6)
    for (let i = 0; i < 4; i++) box('brick', 35.98, 8.2 + i * .42, side * (3.92 - i * .91), .95, .65, .88)
  }
  portalWall(36.46, .87, 1.57, 2.58, 1.40, 7.85)
  box('stone', 35.4, 5.53, 0, .21, .16, 9.20)
  const sign = box('oak', 35.19, 1.57, -2.74, .12, .57, .67)
  sign.userData.exhibitId = 'cloister'
  targets.push(sign)

  const rib = new THREE.CylinderGeometry(.13, .17, 4.26, 12)
  for (const x of [36.7, 39.25, 41.8, 44.35]) {
    arch(x, 0, floor, 3.57, 3.55, 2.52, .12, 'brick')
    for (const side of [-1, 1]) {
      piece(rib, 'brick', x, 2.97, side * 3.57)
      box('stone', x, 1.02, side * 3.57, .52, .30, .52, true)
      box('brick', x, 3.77, side * 4.49, .57, 5.85, .64, true)
    }
  }
  for (const side of [-1, 1]) {
    box('brick', 41.15, 1.65, side * 4.5, 10.7, 1.62, .54, true)
    box('brick', 41.15, 6.4, side * 4.5, 10.7, 1.07, .54)
    box('stone', 41.15, 2.51, side * 4.21, 10.7, .13, .28)
    for (const x of [37.95, 40.52, 43.05]) {
      box('brick', x, 4.35, side * 4.52, .27, 3.66, .35)
      const glass = new THREE.MeshPhysicalMaterial({ color: side < 0 ? 0xdce9dd : 0xe5c395, transparent: true, opacity: .56, depthWrite: false, roughness: .42 })
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.12, 3.3), glass)
      pane.position.set(x, 4.25, z + side * 4.48)
      pane.rotation.y = side > 0 ? Math.PI : 0
      glass.side = THREE.DoubleSide
      scene.add(pane)
      box('stone', x, 4.31, side * 4.45, 2.25, .085, .18)
    }
    box('roof', 41.1, 7.45, side * 2.41, 11.45, .22, 5.47).rotation.x = side * .41
    box('brick', 45.75, 3.05, side * 3.24, .55, 4.42, 2.30, true)
    box('oak', 39.7, 1.32, side * 2.32, 3.75, .11, .4, true)
    box('oak', 42.55, 1.32, side * 2.32, 1.47, .11, .4, true)
  }
  arch(45.75, 0, floor, 1.78, 2.53, 1.44, .20, 'brick')
  portalWall(46, .49, 1.68, 2.53, 1.44, 7.31)
  const vault = new THREE.PlaneGeometry(10.0, 8.45, 1, 36)
  const vertices = vault.getAttribute('position')
  for (let i = 0; i < vertices.count; i++) {
    const across = vertices.getY(i)
    const t = Math.min(1, Math.abs(across) / 3.57)
    vertices.setXYZ(i, vertices.getX(i), 4.46 + 2.52 * (1 - t ** 1.5), across)
  }
  vault.computeVertexNormals()
  piece(vault, 'plaster', 41.0, 0, 0)
  const light = new THREE.PointLight(0xffe6c6, 55, 15, 2)
  light.position.set(39.5, 5.8, z - 1.3)
  scene.add(light)

  buildConventWing({ scene, box, piece, paving, arch, targets, materials })
  return surfaces
}
