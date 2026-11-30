import * as THREE from 'three'

type Materials = Record<'brick' | 'stone' | 'oak' | 'roof' | 'cobble' | 'plaster' | 'dark', THREE.Material>

export function buildMonastery(scene: THREE.Scene, targets: THREE.Mesh[], obstacles: THREE.Box3[], materials: Materials) {
  const z = 13.5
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
    if (wall) {
      obstacles.push(new THREE.Box3().setFromObject(mesh))
      targets.push(mesh)
    }
    return mesh
  }

  function paving(x: number, across: number, length: number, width: number, height: number, material: keyof Materials = 'stone') {
    box(material, x, height - .12, across, length, .24, width)
    surfaces.push({ x, z: z + across, width: length, depth: width, height })
  }

  // Four 21 cm risers, each with a separate walk surface.
  paving(23.25, 0, 9.5, 4.6, 0, 'cobble')
  paving(29.8, 0, 4.18, 9.4, 0, 'cobble')
  for (let step = 1; step <= 4; step++) {
    paving(32.15 + (step - 1) * .60, 0, .60, 6.9 - step * .16, step * .21)
  }
  paving(34.65, 0, 1.4, 6.25, floor)
  paving(40.75, 0, 10.8, 8.8, floor)
  paving(49.8, 0, 7.3, 11.8, floor, 'cobble')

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
  for (let i = 0; i < 15; i++) {
    const x = 36.71 + i * .58
    for (const side of [-1, 1]) box(i % 3 === 0 ? 'stone' : 'brick',
      x, floor + .004, side * .48, .557, .012, .88)
  }
  for (const side of [-1, 1]) {
    for (const x of [48.5, 50.75]) {
      const trim = new THREE.Group()
      trim.position.set(x - 1.12, 0, z + side * 3.52)
      const controls = [new THREE.Vector3(-1.12, 2.44, 0), new THREE.Vector3(-.78, 2.94, 0),
        new THREE.Vector3(0, 3.36, 0), new THREE.Vector3(.78, 2.94, 0), new THREE.Vector3(1.12, 2.44, 0)]
      trim.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(controls), 22, .083, 8), materials.stone))
      scene.add(trim)
    }
  }
  const light = new THREE.PointLight(0xffe6c6, 55, 15, 2)
  light.position.set(39.5, 5.8, z - 1.3)
  scene.add(light)

  // Separate interpretive court for St. Johannis.
  box('brick', 53.55, 2.4, 0, .45, 3.12, 12.2, true)
  for (const side of [-1, 1]) {
    box('brick', 49.72, 2.29, side * 6.03, 7.8, 2.9, .45, true)
    box('roof', 49.72, 3.75, side * 4.83, 7.9, .19, 2.98).rotation.x = side * -.18
    for (const x of [46.25, 48.5, 50.75, 53]) {
      piece(new THREE.CylinderGeometry(.105, .14, 2.9, 10), 'stone', x, 2.29, side * 3.52)
      box('stone', x, .98, side * 3.52, .34, .28, .34, true)
    }
    box('oak', 49.76, 1.05, side * 1.82, 3.85, .4, 1, true)
    const soil = box('dark', 49.76, 1.27, side * 1.82, 3.67, .06, .85)
    soil.receiveShadow = true
    const herbs = new THREE.MeshStandardMaterial({color: side < 0 ? 0x596a43 : 0x65754d, roughness: 1})
    const tuft = new THREE.ConeGeometry(.11, .25, 5)
    const plants = new THREE.InstancedMesh(tuft, herbs, 72)
    const marker = new THREE.Object3D()
    for (let i = 0; i < 72; i++) {
      marker.position.set(48.05 + (i % 18) * .20, 1.35, z + side * 1.82 + (Math.floor(i / 18) - 1.5) * .17)
      marker.rotation.y = i * 1.4
      marker.scale.setScalar(.62 + (i % 5) * .13)
      marker.updateMatrix()
      plants.setMatrixAt(i, marker.matrix)
    }
    scene.add(plants)
  }
  return surfaces
}
