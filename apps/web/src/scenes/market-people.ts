import * as THREE from 'three'
import { createPeopleRenderer, type PersonAppearance } from '../rendering/people'

interface PersonSpec extends PersonAppearance {
  id: string
  clothes: number
  route: [number, number][]
  pause?: number
  heading?: number
}

const people: PersonSpec[] = [
  { id: 'gate-guard-left', shade: 0xb89276, height: 1.055, build: 1.09, age: 0.30, clothes: 2, route: [[-3.25, 23.20]], hood: false, guard: true, heading: Math.PI },
  { id: 'gate-guard-right', shade: 0xc59778, clothes: 0, route: [[3.25, 23.20]], hood: false, guard: true, heading: Math.PI },
  { id: 'clothier', shade: 0xc49777, height: 0.96, build: 0.93, age: 0.45, clothes: 3, route: [[-4.8, 4.64]], hood: true, heading: 0.12 },
  { id: 'fishmonger', shade: 0xb9896e, height: 1.01, build: 1.12, age: 0.80, clothes: 0, route: [[5.05, 4.38]], hood: false, heading: -0.15 },
  { id: 'weaver', shade: 0xbf987d, height: 0.97, build: 1.03, age: 0.58, clothes: 0, hood: true, pause: 4, route: [[-3.92, 7.04], [-3.84, 2.2], [-5.6, 0.1], [-4.1, 2.3]] },
  { id: 'cook', shade: 0xbf9176, height: 1.02, build: 1.1, age: 0.51, clothes: 1, hood: false, pause: 3, route: [[4.8, 6.92], [3.4, 8.24], [3.45, 1.64], [6.2, 0.24], [3.4, 1.8], [3.4, 7.85]] },
  { id: 'potter', shade: 0xbc9074, height: 0.98, age: 0.41, clothes: 2, hood: false, heading: 0.18, route: [[6.18, -2.2]] },
  { id: 'fruit-seller', shade: 0xcfa88a, height: 0.94, age: 0.57, clothes: 1, hood: true, heading: -0.21, route: [[-6.21, -2.31]] },
  { id: 'lane-resident', shade: 0xc6a286, height: 0.99, build: 0.91, age: 0.32, clothes: 1, hood: true, pause: 1.8,
    route: [[-23,3.35],[-27,4.12],[-21.6,3.79]] },
  { id: 'lane-carrier', shade: 0xd0ac8a, height: 1.04, build: 1.06, age: 0.48, clothes: 0, hood: false,
    route: [[22,13.64],[27.4,13.17],[24.3,14.05]] },
  { id: 'porter', shade: 0xa27658, height: 1.045, build: 1.12, age: 0.28, clothes: 2, route: [[-2.6, -6], [1.85, -5.6], [2.46, 3.75], [1.18, 8.4], [-2.7, 8.15], [-2.75, 1.25]], hood: false },
  { id: 'shopper', shade: 0xd1a98c, height: 0.94, build: 0.91, age: 0.14, clothes: 1, route: [[-9, 7.7], [-8.5, 2], [-8.7, -4.5], [-10.45, -5.8], [-11.0, 2.15], [-10.6, 7.4]], hood: true },
  { id: 'journeyman', shade: 0xc6a286, height: 0.99, build: 0.94, age: 0.18, clothes: 0, route: [[10.05, -6], [8.75, -2.7], [8.9, 3.1], [10.6, 7.6], [11.65, 2]], hood: false },
]

export function createMarketPeople(scene: THREE.Scene, targets: THREE.Mesh[], obstacles: THREE.Box3[],
  garments: THREE.MeshStandardMaterial[], dark: THREE.Material, leather: THREE.Material, portrait: THREE.BufferGeometry) {
  const renderer = createPeopleRenderer(dark, leather, portrait)
  const labelGeometry = new THREE.BoxGeometry(0.46, 1.73, 0.41)
  const targetMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })

  function outfit(spec: PersonSpec) {
    const { person, shadow, pose } = renderer.personModel(spec, garments[spec.clothes])
    const target = new THREE.Mesh(labelGeometry, targetMaterial)
    target.position.y = 0.88
    target.userData.exhibitId = spec.id
    person.add(target)
    targets.push(target)
    person.position.set(spec.route[0][0], 0, spec.route[0][1])
    person.rotation.y = spec.heading ?? 0
    shadow.position.set(person.position.x, 0.006, person.position.z)
    scene.add(person, shadow)
    const bounds = new THREE.Box3()
    obstacles.push(bounds)
    return { person, shadow, bounds, spec, pose, waypoint: 1, phase: spec.route[0][0], waiting: spec.pause ?? 0, walking: 0 }
  }

  const actors = people.map(outfit)
  function updateBounds(actor: typeof actors[number]) {
    const { x, z } = actor.person.position
    const halfWidth = 0.23 * actor.person.scale.x
    actor.bounds.min.set(x - halfWidth, 0, z - 0.21)
    actor.bounds.max.set(x + halfWidth, 1.75 * actor.person.scale.y, z + 0.21)
  }
  actors.forEach(updateBounds)
  const step = new THREE.Vector3()
  return (delta: number, viewer: THREE.Vector3) => {
    for (const actor of actors) {
      const position = actor.person.position
      const isClose = Math.hypot(viewer.x - position.x, viewer.z - position.z) < 1.85
      const permanentStand = actor.spec.route.length === 1
      const waypoint = !permanentStand && actor.spec.route[actor.waypoint]
      step.set(waypoint ? waypoint[0] - position.x : 0, 0, waypoint ? waypoint[1] - position.z : 0)
      const distance = step.length()
      actor.waiting = Math.max(0, actor.waiting - delta)
      const walking = actor.waiting === 0 && !permanentStand && !isClose && distance > 0.06
      if (walking) {
        const direction = Math.atan2(step.x, step.z)
        const angle = direction - actor.person.rotation.y
        actor.person.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, delta * 5)
        position.addScaledVector(step, Math.min(distance, delta * 1.02) / distance)
      } else if (!permanentStand && !isClose && distance <= 0.06) {
        actor.waiting = actor.spec.pause ?? 0
        actor.waypoint = (actor.waypoint + 1) % actor.spec.route.length
      } else if (isClose) {
        const direction = Math.atan2(viewer.x - position.x, viewer.z - position.z)
        const angle = direction - actor.person.rotation.y
        actor.person.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, delta * 4)
      }
      actor.walking = THREE.MathUtils.damp(actor.walking, Number(walking), 9, delta)
      actor.phase += delta * (walking ? 8.9 : 2)
      position.y = actor.pose(actor.phase, actor.walking, permanentStand && !actor.spec.guard && isClose)
      actor.shadow.position.set(position.x, 0.006, position.z)
      updateBounds(actor)

    }
  }
}
