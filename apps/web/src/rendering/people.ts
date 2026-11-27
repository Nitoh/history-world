import * as THREE from 'three'

export interface PersonAppearance {
  shade: number
  hood: boolean
  guard?: boolean
  height?: number
  build?: number
  age?: number
}

export function createPeopleRenderer(dark: THREE.Material, leather: THREE.Material) {
  const ellipsoid = new THREE.SphereGeometry(1, 22, 15)
  const eye = new THREE.MeshStandardMaterial({ color: 0xeee0d0, roughness: 0.45 })
  const pupil = new THREE.MeshStandardMaterial({ color: 0x302721 })
  const iron = new THREE.MeshStandardMaterial({ color: 0x728084, roughness: 0.54, metalness: 0.53 })
  const trim = new THREE.MeshStandardMaterial({ color: 0x9f815f, roughness: 0.9 })

  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const context = canvas.getContext('2d')!
  const fade = context.createRadialGradient(32, 32, 3, 32, 32, 32)
  fade.addColorStop(0, '#30251699')
  fade.addColorStop(0.55, '#3025166b')
  fade.addColorStop(1, '#30251600')
  context.fillStyle = fade
  context.fillRect(0, 0, 64, 64)
  const shadowMap = new THREE.CanvasTexture(canvas)
  shadowMap.colorSpace = THREE.SRGBColorSpace
  const shadowMaterial = new THREE.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false })
  const shadowShape = new THREE.PlaneGeometry(0.87, 0.64)

  function shape(parent: THREE.Object3D, material: THREE.Material,
    x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new THREE.Mesh(ellipsoid, material)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    mesh.castShadow = true
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }

  function limb(parent: THREE.Group, x: number, y: number) {
    const part = new THREE.Group()
    part.position.set(x, y, 0)
    parent.add(part)
    return part
  }

  const weaveCanvas = document.createElement('canvas')
  weaveCanvas.width = weaveCanvas.height = 128
  const weaveContext = weaveCanvas.getContext('2d')!
  weaveContext.fillStyle = '#929292'
  weaveContext.fillRect(0, 0, 128, 128)
  for (let offset = 0; offset < 128; offset += 4) {
    weaveContext.fillStyle = '#9d9d9d'
    weaveContext.fillRect(offset, 0, 1, 128)
    weaveContext.fillStyle = '#838383'
    weaveContext.fillRect(0, offset + 1, 128, 1)
  }
  const weave = new THREE.CanvasTexture(weaveCanvas)
  weave.wrapS = weave.wrapT = THREE.RepeatWrapping
  weave.repeat.set(3, 4)

  function faceGeometry(age: number) {
    const geometry = new THREE.SphereGeometry(1, 48, 36)
    const vertices = geometry.getAttribute('position')
    for (let index = 0; index < vertices.count; index++) {
      const x = vertices.getX(index)
      const y = vertices.getY(index)
      const z = vertices.getZ(index)
      const front = Math.pow(Math.max(0, z), 3)
      const nose = Math.exp(-((x / 0.185) ** 2 + ((y - 0.01) / 0.23) ** 2)) * 0.029
      const cheek = Math.exp(-(((Math.abs(x) - 0.53) / 0.29) ** 2 + ((y + 0.11) / 0.24) ** 2)) * 0.011
      const eyes = Math.exp(-(((Math.abs(x) - 0.38) / 0.25) ** 2 + ((y - 0.30) / 0.15) ** 2)) * 0.010
      const jaw = 1 - Math.max(0, -y) * (0.23 - age * 0.09)
      vertices.setXYZ(index, x * 0.094 * jaw, y * 0.129,
        z * (z > 0 ? 0.091 : 0.104) + front * (nose + cheek - eyes))
    }
    geometry.computeVertexNormals()
    return geometry
  }

  function personModel(spec: PersonAppearance, wardrobe: THREE.MeshStandardMaterial) {
    const person = new THREE.Group()
    const age = spec.age ?? 0.35
    const cloth = wardrobe.clone()
    cloth.bumpMap = weave
    cloth.bumpScale = 0.022
    const skin = new THREE.MeshStandardMaterial({ color: spec.shade, roughness: 0.88 })
    const hair = new THREE.MeshStandardMaterial({ color: spec.hood ? 0x433226 : 0x463329, roughness: 0.93 })

    const coatGeometry = new THREE.LatheGeometry([
      [0, 0.62], [0.225, 0.62], [0.224, 0.65], [0.195, 0.75],
      [0.145, 0.94], [0.161, 1.17], [0.206, 1.32], [0.196, 1.37], [0.085, 1.42], [0, 1.42],
    ].map(([x, y]) => new THREE.Vector2(x, y)), 38)
    const folds = coatGeometry.getAttribute('position')
    for (let index = 0; index < folds.count; index++) {
      const x = folds.getX(index), y = folds.getY(index), z = folds.getZ(index)
      const angle = Math.atan2(z, x)
      const hem = Math.max(0, 1 - (y - 0.62) / 0.36)
      const strength = 1 + (0.040 + hem * 0.07) * Math.cos(angle * 9 + y * 11)
        + hem * 0.034 * Math.sin(angle * 15 - y * 12)
      folds.setXYZ(index, x * strength, y + hem * Math.cos(angle * 5) * 0.012, z * strength)
    }
    if (spec.hood) {
      // Longer gowns widen below the hips and fall in heavier vertical folds.
      for (let i = 0; i < folds.count; i++) {
        const y = folds.getY(i)
        const skirt = THREE.MathUtils.clamp((0.98 - y) / 0.36, 0, 1)
        folds.setXYZ(i, folds.getX(i) * (1 + skirt * 0.35), y - skirt * 0.43,
          folds.getZ(i) * (1 + skirt * 0.45))
      }
    }
    coatGeometry.computeVertexNormals()
    const coat = new THREE.Mesh(coatGeometry, cloth)
    coat.scale.z = 0.64
    coat.castShadow = true
    coat.receiveShadow = true
    person.add(coat)
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.152, 0.044, 26), leather)
    belt.scale.z = 0.69
    belt.position.y = 0.96
    person.add(belt)
    shape(person, trim, 0, 0.958, 0.113, 0.033, 0.021, 0.010)
    shape(person, leather, spec.hood ? 0.162 : -0.162, 0.86, 0.03, 0.069, 0.099, 0.044)
    shape(person, skin, 0, 1.436, 0.01, 0.06, 0.083, 0.052)
    shape(person, hair, 0, 1.587, -0.031, 0.101, 0.129, 0.091)
    const head = new THREE.Mesh(faceGeometry(age), skin)
    head.position.set(0, 1.576, 0.008)
    head.receiveShadow = true
    person.add(head)
    const lip = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.shade).multiplyScalar(0.67),
      roughness: 0.82,
    })
    shape(person, lip, 0, 1.535, 0.097, 0.025, 0.004, 0.003)
    for (const side of [-1, 1]) {
      shape(person, skin, side * 0.092, 1.58, -0.002, 0.015, 0.023, 0.011)
      const white = shape(person, eye, side * 0.036, 1.611, 0.093, 0.015, 0.005, 0.006)
      white.rotation.y = side * 0.16
      shape(person, pupil, side * 0.036, 1.611, 0.098, 0.005, 0.005, 0.003)
      const brow = shape(person, hair, side * 0.038, 1.626, 0.092, 0.018, 0.003, 0.004)
      brow.rotation.z = side * 0.14
    }
    if (!spec.hood && !spec.guard && age > 0.60) {
      const beard = shape(person, hair, 0, 1.498, 0.077, 0.061, 0.043, 0.028)
      beard.rotation.x = 0.14
    }
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.122, 24, 16, 0, Math.PI * 2, 0, spec.hood ? 2.0 : 1.52), spec.hood ? trim : cloth)
    hat.scale.set(1, spec.hood ? 1.25 : 0.77, 0.94)
    hat.position.set(0, 1.64, spec.hood ? -0.037 : -0.01)
    hat.castShadow = true
    if (spec.guard) {
      const helmet = shape(person, iron, 0, 1.689, -0.028, 0.135, 0.138, 0.124)
      helmet.rotation.x = -0.17
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.013, 10, 28), iron)
      rim.rotation.x = Math.PI / 2
      rim.position.set(0, 1.666, -0.006)
      person.add(rim)
      shape(person, iron, 0, 1.19, 0.065, 0.177, 0.20, 0.075)
      const shield = shape(person, leather, -0.245, 0.93, 0.145, 0.168, 0.275, 0.055)
      shield.rotation.z = -0.15
      shape(person, iron, -0.245, 0.96, 0.20, 0.047, 0.045, 0.025)
      hat.geometry.dispose()
    } else person.add(hat)
    if (spec.hood) {
      const mantle = shape(person, trim, 0, 1.37, -0.055, 0.218, 0.098, 0.139)
      mantle.rotation.x = 0.14
    }

    const arms: THREE.Group[] = []
    const legs: THREE.Group[] = []
    const elbows: THREE.Group[] = []
    const knees: THREE.Group[] = []
    for (const side of [-1, 1]) {
      const arm = limb(person, side * 0.177, 1.30)
      arm.rotation.z = side * 0.10
      shape(arm, cloth, side * 0.032, -0.12, 0, 0.077, 0.177, 0.074)
      const elbow = limb(arm, side * 0.044, -0.245)
      shape(elbow, cloth, side * 0.007, -0.069, 0.022, 0.052, 0.132, 0.050)
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.043, 0.027, 18), trim)
      cuff.position.set(side * 0.010, -0.175, 0.023)
      elbow.add(cuff)
      shape(elbow, skin, side * 0.010, -0.22, 0.027, 0.031, 0.049, 0.022)
      arms.push(arm)
      elbows.push(elbow)
      const leg = limb(person, side * 0.098, 0.77)
      shape(leg, dark, 0, -0.17, 0, 0.070, 0.222, 0.073)
      const knee = limb(leg, 0, -0.345)
      shape(knee, dark, 0, -0.14, -0.006, 0.051, 0.183, 0.054)
      shape(knee, leather, 0, -0.29, 0, 0.054, 0.093, 0.059)
      shape(knee, leather, 0, -0.363, 0.052, 0.065, 0.045, 0.118)
      legs.push(leg)
      knees.push(knee)
    }

    const scale = spec.height ?? 1
    person.scale.set((spec.build ?? 1) * scale, scale, scale)
    person.traverse(object => { object.castShadow = false })
    const shadow = new THREE.Mesh(shadowShape, shadowMaterial)
    shadow.rotation.x = -Math.PI / 2
    function pose(phase: number, stride: number, greeting: boolean) {
      const swing = Math.sin(phase) * stride
      coat.scale.z = 0.64 + Math.sin(phase * 0.62) * (1 - stride) * 0.006
      for (let index = 0; index < 2; index++) {
        const side = index === 0 ? 1 : -1
        legs[index].rotation.x = side * swing * 0.42
        knees[index].rotation.x = Math.max(0, side * swing) * 0.51
        arms[index].rotation.x = -side * swing * 0.32 - 0.06
        elbows[index].rotation.x = -0.13 + Math.min(0, side * swing) * 0.18
        if (greeting && index === 1) elbows[index].rotation.x -= 0.40 + Math.sin(phase) * 0.10
      }
      return Math.abs(swing) * 0.021
    }

    return { person, shadow, pose }
  }

  return { personModel }
}
