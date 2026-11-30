import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

interface BuildingMaterials {
  masonry: THREE.Material
  plaster: THREE.Material
  timber: THREE.Material
  stone: THREE.Material
  tile: THREE.Material
  recess: THREE.Material
}

interface HouseOptions {
  loadingLoft?: boolean
  width: number
  height: number
  depth?: number
  timberFrame?: boolean
  variation?: number
}

export function createBuildingRenderer(materials: BuildingMaterials) {
  const unit = new THREE.BoxGeometry()
  let roofTile: THREE.BufferGeometry | undefined
  const timber = materials.timber
  const stone = materials.stone

  function piece(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  function box(parent: THREE.Object3D, material: THREE.Material, x: number, y: number, z: number,
    width: number, height: number, depth: number, radius = 0) {
    if (radius) return piece(parent, new RoundedBoxGeometry(width, height, depth, 2, radius), material, x, y, z)
    const mesh = piece(parent, unit, material, x, y, z)
    mesh.scale.set(width, height, depth)
    return mesh
  }

  function outline(w: number, h: number, pointed: boolean) {
    const shape = new THREE.Shape()
    const spring = h * (pointed ? 0.65 : 0.73)
    shape.moveTo(-w / 2, 0)
    shape.lineTo(w / 2, 0)
    shape.lineTo(w / 2, spring)
    if (pointed) {
      shape.quadraticCurveTo(w / 2, h * 0.85, 0, h)
      shape.quadraticCurveTo(-w / 2, h * 0.85, -w / 2, spring)
    } else shape.bezierCurveTo(w / 2, h * 1.09, -w / 2, h * 1.09, -w / 2, spring)
    shape.closePath()
    return shape
  }

  function opening(parent: THREE.Object3D, options: {
    x: number
    bottom: number
    z: number
    width: number
    height: number
    pointed?: boolean
    door?: boolean
    frame?: THREE.Material
  }) {
    const { x, bottom, z, width, height, pointed = false, door = false, frame = stone } = options
    const surround = outline(width + 0.21, height + 0.14, pointed)
    surround.holes.push(outline(width, height, pointed))
    piece(parent, new THREE.ExtrudeGeometry(surround, {
      depth: 0.12, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.023, bevelThickness: 0.019, curveSegments: 14,
    }), frame, x, bottom, z)
    piece(parent, new THREE.ShapeGeometry(outline(width - 0.014, height - 0.014, pointed), 16),
      door ? timber : materials.recess, x, bottom, z - 0.011)
    if (door) {
      for (let stave = -2; stave <= 2; stave++) {
        box(parent, materials.recess, x + width * stave * 0.15, bottom + height * 0.35, z + 0.005, 0.016, height * 0.68, 0.015)
      }
      box(parent, materials.recess, x + width * 0.25, bottom + height * 0.46, z + 0.022, 0.073, 0.073, 0.035, 0.013)
    } else {
      for (const offset of [-0.19, 0.19]) box(parent, timber, x + offset * width, bottom + height * 0.41, z + 0.032, 0.035, height * 0.8, 0.04)
      box(parent, timber, x, bottom + height * 0.47, z + 0.033, width * 0.95, 0.039, 0.042)
    }
    if (!door) box(parent, stone, x, bottom + 0.01, z + 0.095, width + 0.33, 0.11, 0.29, 0.035)
  }

  function addRoof(parent: THREE.Object3D, half: number, eaves: number, depth: number, rise: number, index: number) {
    if (!roofTile) {
      roofTile = new THREE.PlaneGeometry(0.272, 0.34, 1, 6)
      roofTile.rotateX(-Math.PI / 2)
      const points = roofTile.getAttribute('position')
      for (let index = 0; index < points.count; index++) {
        const z = Math.abs(points.getZ(index)) / 0.17
        points.setY(index, Math.max(0, 1 - z * z) * 0.026)
      }
      roofTile.computeVertexNormals()
    }
    const slope = Math.hypot(half, rise)
    const rows = Math.ceil(slope / 0.285)
    const columns = Math.ceil(depth / 0.25)
    const stamp = new THREE.Object3D()
    const tint = new THREE.Color()
    for (const sign of [-1, 1]) {
      const angle = -sign * Math.atan2(rise, half)
      box(parent, materials.tile, sign * half / 2, eaves + rise / 2, -depth / 2,
        slope + 0.26, 0.10, depth + 0.24, 0.025).rotation.z = angle
      const coverings = new THREE.InstancedMesh(roofTile, materials.tile, rows * columns)
      coverings.castShadow = true
      coverings.receiveShadow = true
      for (let row = 0; row < rows; row++) {
        const t = (row + 0.44) / rows
        for (let column = 0; column < columns; column++) {
          const instance = row * columns + column
          const shift = ((column * 23 + row * 7 + index * 11) % 15 - 7) / 1000
          stamp.position.set(sign * half * t, eaves + rise * (1 - t) + 0.069,
            -depth + column * (depth / columns) + 0.10 + (row % 2) * 0.035)
          stamp.rotation.set(0, 0, angle + shift)
          stamp.updateMatrix()
          coverings.setMatrixAt(instance, stamp.matrix)
          tint.setHSL(0.065 + shift, 0.12, 0.44 + ((instance * 13 + index) % 17) / 44)
          coverings.setColorAt(instance, tint)
        }
      }
      parent.add(coverings)
    }
    box(parent, materials.tile, 0, eaves + rise + 0.035, -depth / 2, 0.15, 0.14, depth + 0.23, 0.055)
  }

  function batchDetails(parent: THREE.Group, shell: THREE.Mesh) {
    const batches = new Map<THREE.Material, THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]>()
    for (const object of parent.children) {
      if (!(object instanceof THREE.Mesh) || object instanceof THREE.InstancedMesh ||
          object === shell || Array.isArray(object.material)) continue
      const batch = batches.get(object.material) ?? []
      batch.push(object)
      batches.set(object.material, batch)
    }
    for (const [material, objects] of batches) {
      if (objects.length < 2) continue
      const pieces = objects.map(object => {
        object.updateMatrix()
        const copy = object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone()
        return copy.applyMatrix4(object.matrix)
      })
      const merged = mergeGeometries(pieces)
      for (const geometry of pieces) geometry.dispose()
      if (!merged) continue
      for (const object of objects) {
        parent.remove(object)
        if (object.geometry !== unit) object.geometry.dispose()
      }
      piece(parent, merged, material, 0, 0, 0)
    }
  }

  function house(options: HouseOptions) {
    const { width, height, depth = 3.8, timberFrame = false, variation = 0 } = options
    const parent = new THREE.Group()
    const half = width / 2
    const rise = (timberFrame ? 1.74 : width * .83) + (Math.abs(variation) % 4) * 0.23
    const frame = timberFrame ? timber : variation % 3 === 0 ? stone : materials.masonry
    const wall = timberFrame ? materials.plaster : materials.masonry
    const inset = 0.24
    const shell = box(parent, wall, 0, height / 2, -(depth + inset) / 2, width, height, depth - inset, 0.035)
    const facade = new THREE.Shape([
      new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0),
      new THREE.Vector2(half, height), new THREE.Vector2(-half, height),
    ])
    const entryX = (Math.abs(variation) % 3 - 1) * width * 0.12
    const shopX = entryX <= 0 ? half * 0.57 : -half * 0.57
    const apertures = [
      { x: entryX, bottom: 0.018, width: 0.76, height: 1.93, door: true },
      { x: shopX, bottom: 0.86, width: width * 0.24, height: 0.94 },
      ...[-1, 1].map(side => ({ x: width * 0.239 * side, bottom: height * 0.57, width: 0.59, height: 0.95 })),
    ]
    for (const aperture of apertures) {
      const pointed = !timberFrame && aperture.x !== shopX
      const points = outline(aperture.width, aperture.height, pointed).getPoints(18)
      facade.holes.push(new THREE.Path(points.map(point => point.add(
        new THREE.Vector2(aperture.x, aperture.bottom),
      ))))
      opening(parent, { ...aperture, z: -0.17, pointed, frame })
    }
    piece(parent, new THREE.ExtrudeGeometry(facade, {
      depth: inset, bevelEnabled: false, curveSegments: 18,
    }), wall, 0, 0, -inset)
    const gable = new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0),
      new THREE.Vector2(0, rise)])
    piece(parent, new THREE.ExtrudeGeometry(gable, {
      depth: depth - 0.045, bevelEnabled: true, bevelSegments: 2, bevelThickness: 0.025, bevelSize: 0.032,
    }), wall, 0, height, -depth + 0.023)
    addRoof(parent, half, height, depth, rise, variation)
    box(parent, stone, 0, 0.18, 0.025, width + 0.08, 0.35, 0.19, 0.04)
    box(parent, timberFrame ? timber : stone, 0, height - 0.075, 0.10, width + 0.13, 0.14, 0.22, 0.035)
    box(parent, timberFrame ? timber : stone, 0, height * 0.46, 0.09, width + 0.08, 0.11, 0.19, 0.026)
    box(parent, stone, entryX, 0.046, 0.215, 0.99, 0.092, 0.40, 0.028)
    for (const sign of [-1, 1]) {
      const x = width * 0.239 * sign
      for (const wing of [-1, 1]) {
        box(parent, timber, x + wing * 0.41, height * 0.57 + 0.46, 0.13, 0.19, 0.84, 0.046, 0.013).rotation.y = -wing * 0.24
      }
      if (timberFrame) {
        box(parent, timber, sign * (half - 0.092), height / 2, 0.075, 0.16, height, 0.14, 0.02)
        const brace = box(parent, timber, sign * half * (options.loadingLoft ? 0.82 : 0.58), height * (options.loadingLoft ? 0.75 : 0.74), 0.082, 0.115, height * (options.loadingLoft ? 0.47 : 0.49), 0.11, 0.018)
        brace.rotation.z = -sign * (options.loadingLoft ? 0.09 : 0.30)
      } else if (variation % 2 === 0) {
        box(parent, materials.masonry, sign * (half - 0.11), height / 2, 0.095, 0.20, height, 0.19, 0.027)
      }
    }
    opening(parent, { x: 0, bottom: height + 0.41, z: 0.085, width: 0.31, height: 0.56, pointed: true, frame })
    box(parent, materials.masonry, -half * 0.53, height + rise * 0.64, -depth * 0.64, 0.40, 2.15, 0.49, 0.033)
    box(parent, stone, -half * 0.53, height + rise * 0.64 + 1.08, -depth * 0.64, 0.50, 0.13, 0.59, 0.028)
    // Upper-storey brackets cast small shadows below the projecting sill.
    for (let i = -2; i <= 2; i++) {
      const corbelX = i * width * 0.19
      box(parent, frame, corbelX, height * 0.46 - 0.13, 0.14, 0.13, 0.21, 0.23, 0.028)
        .rotation.x = -0.18
    }
    box(parent, timber, shopX, 0.84, 0.23, width * 0.31, 0.075, 0.44, 0.02)
    if (timberFrame) {
      for (const side of [-1, 1]) {
        const rake = box(parent, timber, side * half / 2, height + rise / 2, 0.11,
          Math.hypot(half, rise), 0.13, 0.16, 0.022)
        rake.rotation.z = -side * Math.atan2(rise, half)
      }
    }
    // Deep eaves, exposed beam ends and varied street fittings read at walking distance.
    for (const side of [-1, 1]) {
      for (let index = 0; index < 4; index++) {
        box(parent, timber, side * (half + .035), height - .10, -.25 - index * depth / 4,
          .31, .17, .17, .018).rotation.z = side * -.17
      }
      if (!timberFrame && Math.abs(variation) % 3 === 1) {
        for (let step = 0; step < 4; step++) {
          const ledge = half * (.87 - step * .23)
          box(parent, wall, side * ledge, height + .23 + step * rise * .22, .027,
            .29, .48, .27, .019)
          box(parent, stone, side * ledge, height + .48 + step * rise * .22, .065,
            .32, .073, .33, .015)
        }
      }
    }
    if (timberFrame) {
      for (const side of [-1, 1]) {
        box(parent, timber, side * width * .23, height * .46 - .37, .20, .12, .55, .18, .016)
          .rotation.x = -.45
      }
      if (Math.abs(variation) % 2 === 0) {
        box(parent, stone, shopX, .57, .16, width * .25, .53, .33, .035)
      }
    } else {
      box(parent, stone, 0, height * .46 + .065, .15, width + .14, .07, .23, .018)
      for (const x of [-half + .26, half - .26]) {
        box(parent, wall, x, .8, .14, .38, 1.58, .29, .035)
        box(parent, stone, x, 1.62, .17, .43, .09, .35, .02)
      }
    }
    batchDetails(parent, shell)
    return { object: parent, collision: shell }
  }

  return { house, opening, box }
}
