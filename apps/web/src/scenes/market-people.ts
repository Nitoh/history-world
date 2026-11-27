import * as THREE from 'three'

interface PersonSpec {
  id: string
  shade: number
  clothes: number
  route: [number, number][]
  hood: boolean
  heading?: number
  guard?: boolean
}

const people: PersonSpec[] = [
  { id: 'gate-guard-left', shade: 0xb89276, clothes: 2, route: [[-3.25, 23.20]], hood: false, guard: true, heading: Math.PI },
  { id: 'gate-guard-right', shade: 0xc59778, clothes: 0, route: [[3.25, 23.20]], hood: false, guard: true, heading: Math.PI },
  { id: 'clothier', shade: 0xc49777, clothes: 3, route: [[-4.8, 4.64]], hood: true, heading: 0.12 },
  { id: 'fishmonger', shade: 0xb9896e, clothes: 0, route: [[5.05, 4.38]], hood: false, heading: -0.15 },
  { id: 'porter', shade: 0xa27658, clothes: 2, route: [[-2.6, -6], [1.85, -5.6], [2.46, 3.75], [1.18, 8.4], [-2.7, 8.15], [-2.75, 1.25]], hood: false },
  { id: 'shopper', shade: 0xd1a98c, clothes: 1, route: [[-9, 7.7], [-8.5, 2], [-8.7, -4.5], [-10.45, -5.8], [-11.0, 2.15], [-10.6, 7.4]], hood: true },
  { id: 'journeyman', shade: 0xc6a286, clothes: 0, route: [[10.05, -6], [8.75, -2.7], [8.9, 3.1], [10.6, 7.6], [11.65, 2]], hood: false },
]

export function createMarketPeople(scene: THREE.Scene, targets: THREE.Mesh[], obstacles: THREE.Box3[],
  garments: THREE.MeshStandardMaterial[], dark: THREE.Material, leather: THREE.Material) {
  const ellipsoid = new THREE.SphereGeometry(1, 22, 15)
  const eye = new THREE.MeshStandardMaterial({ color: 0xeee0d0, roughness: 0.45 })
  const pupil = new THREE.MeshStandardMaterial({ color: 0x302721 })
  const iron = new THREE.MeshStandardMaterial({ color: 0x728084, roughness: 0.54, metalness: 0.53 })
  const trim = new THREE.MeshStandardMaterial({ color: 0x9f815f, roughness: 0.9 })
  const labelGeometry = new THREE.BoxGeometry(0.46, 1.73, 0.41)
  const targetMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })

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

  function outfit(spec: PersonSpec) {
    const person = new THREE.Group()
    const skin = new THREE.MeshStandardMaterial({ color: spec.shade, roughness: 0.88 })
    const cloth = garments[spec.clothes]
    const hair = new THREE.MeshStandardMaterial({ color: spec.hood ? 0x433226 : 0x463329, roughness: 0.93 })

    const coat = new THREE.Mesh(new THREE.LatheGeometry([
      [0, 0.62], [0.225, 0.62], [0.224, 0.65], [0.195, 0.75],
      [0.145, 0.94], [0.161, 1.17], [0.206, 1.32], [0.196, 1.37], [0.085, 1.42], [0, 1.42],
    ].map(([x, y]) => new THREE.Vector2(x, y)), 28), cloth)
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
    shape(person, hair, 0, 1.58, -0.028, 0.115, 0.145, 0.100)
    shape(person, skin, 0, 1.575, 0.014, 0.102, 0.136, 0.099)
    shape(person, skin, 0, 1.529, 0.050, 0.075, 0.069, 0.069)
    shape(person, skin, 0, 1.571, 0.115, 0.021, 0.026, 0.028)
    const brow = shape(person, hair, 0, 1.522, 0.112, 0.029, 0.007, 0.0035)
    brow.castShadow = false
    for (const side of [-1, 1]) {
      shape(person, skin, side * 0.101, 1.583, 0.005, 0.017, 0.027, 0.012)
      shape(person, eye, side * 0.041, 1.611, 0.101, 0.020, 0.008, 0.006).castShadow = false
      shape(person, pupil, side * 0.039, 1.612, 0.107, 0.007, 0.007, 0.003).castShadow = false
      shape(person, hair, side * 0.043, 1.626, 0.097, 0.025, 0.006, 0.005).castShadow = false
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
    for (const side of [-1, 1]) {
      const arm = limb(person, side * 0.177, 1.30)
      arm.rotation.z = side * 0.10
      shape(arm, cloth, side * 0.032, -0.12, 0, 0.077, 0.177, 0.074)
      shape(arm, cloth, side * 0.047, -0.31, 0.035, 0.057, 0.134, 0.056)
      shape(arm, skin, side * 0.051, -0.439, 0.055, 0.038, 0.060, 0.028)
      arms.push(arm)
      const leg = limb(person, side * 0.098, 0.77)
      shape(leg, dark, 0, -0.22, 0, 0.074, 0.265, 0.072)
      shape(leg, dark, 0, -0.51, -0.009, 0.058, 0.21, 0.064)
      shape(leg, leather, 0, -0.708, 0.05, 0.071, 0.055, 0.14)
      legs.push(leg)
    }

    const target = new THREE.Mesh(labelGeometry, targetMaterial)
    target.position.y = 0.88
    target.userData.exhibitId = spec.id
    person.add(target)
    targets.push(target)
    person.position.set(spec.route[0][0], 0, spec.route[0][1])
    person.rotation.y = spec.heading ?? 0
    person.traverse(object => { object.castShadow = false })
    const shadow = new THREE.Mesh(shadowShape, shadowMaterial)
    shadow.rotation.x = -Math.PI / 2
    shadow.position.set(person.position.x, 0.006, person.position.z)
    scene.add(person, shadow)
    const bounds = new THREE.Box3(
      new THREE.Vector3(person.position.x - 0.23, 0, person.position.z - 0.21),
      new THREE.Vector3(person.position.x + 0.23, 1.75, person.position.z + 0.21))
    obstacles.push(bounds)
    return { person, shadow, bounds, spec, arms, legs, waypoint: 1, phase: 0, walking: 0 }
  }

  const actors = people.map(outfit)
  const step = new THREE.Vector3()
  return (delta: number, viewer: THREE.Vector3) => {
    for (const actor of actors) {
      const position = actor.person.position
      const isClose = Math.hypot(viewer.x - position.x, viewer.z - position.z) < 1.85
      const permanentStand = actor.spec.route.length === 1
      const waypoint = !permanentStand && actor.spec.route[actor.waypoint]
      step.set(waypoint ? waypoint[0] - position.x : 0, 0, waypoint ? waypoint[1] - position.z : 0)
      const distance = step.length()
      const walking = !permanentStand && !isClose && distance > 0.06
      if (walking) {
        const direction = Math.atan2(step.x, step.z)
        const angle = direction - actor.person.rotation.y
        actor.person.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, delta * 5)
        position.addScaledVector(step, Math.min(distance, delta * 1.02) / distance)
      } else if (!permanentStand && !isClose && distance <= 0.06) {
        actor.waypoint = (actor.waypoint + 1) % actor.spec.route.length
      } else if (isClose) {
        const direction = Math.atan2(viewer.x - position.x, viewer.z - position.z)
        const angle = direction - actor.person.rotation.y
        actor.person.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, delta * 4)
      }
      actor.walking = THREE.MathUtils.damp(actor.walking, Number(walking), 9, delta)
      actor.phase += delta * (walking ? 8.9 : 2)
      const swing = Math.sin(actor.phase) * actor.walking
      position.y = Math.abs(swing) * 0.026
      actor.shadow.position.set(position.x, 0.006, position.z)
      actor.bounds.min.set(position.x - 0.23, 0, position.z - 0.21)
      actor.bounds.max.set(position.x + 0.23, 1.75, position.z + 0.21)
      for (const [index, leg] of actor.legs.entries()) leg.rotation.x = (index ? -1 : 1) * swing * 0.51
      for (const [index, arm] of actor.arms.entries()) {
        arm.rotation.x = (index ? 1 : -1) * swing * 0.39 - 0.07
        if (permanentStand && !actor.spec.guard && isClose && index === 1) arm.rotation.x -= 0.23 + Math.sin(actor.phase) * 0.10
      }
    }
  }
}
