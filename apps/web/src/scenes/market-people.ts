import type { MarketAppearance, MarketCharacters } from '../rendering/fishmonger'
import * as THREE from 'three'

interface PersonSpec {
  id: string
  route: [number, number][]
  pause?: number
  heading?: number
  height?: number
}

const people: PersonSpec[] = [
  { id: 'gate-guard-left', route: [[-3.25, 23.20]], heading: Math.PI },
  { id: 'gate-guard-right', route: [[3.25, 23.20]], heading: Math.PI },
  { id: 'clothier', route: [[-4.8, 4.64]], heading: 0.12 },
  { id: 'fishmonger', route: [[5.05, 4.38]], heading: -0.15 },
  { id: 'weaver', pause: 4, route: [[-3.92, 7.04], [-3.84, 2.2], [-5.6, 0.1], [-4.1, 2.3]] },
  { id: 'monk', pause: 3.2, route: [[-1.4, -4.2], [-.85,-.8], [-1.6,1.3], [-2.0,-.55]], heading: 0.25 },
  { id: 'guardian', height: .84, route: [[38.3, 11.74]], heading: -Math.PI / 2 },
  { id: 'sacristan', height: .84, pause: 2, route: [[42.2, 14.5], [43.4, 14.65], [39.4, 14.55]] },
  { id: 'abbess', height: .84, route: [[52.2, 25.4]], heading: Math.PI / 2 },
  { id: 'sister', height: .84, pause: 2, route: [[50.95, 25.8], [51.65, 26.35], [51.43, 27.35], [50.52, 27.24]] },
  { id: 'cook', pause: 3, route: [[4.8, 6.92], [3.4, 8.24], [3.45, 1.64], [6.2, 0.24], [3.4, 1.8], [3.4, 7.85]] },
  { id: 'potter', heading: 0.18, route: [[6.18, -2.2]] },
  { id: 'fruit-seller', heading: -0.21, route: [[-6.21, -2.31]] },
  { id: 'lane-resident', pause: 1.8,
    route: [[-23,3.35],[-27,4.12],[-21.6,3.79]] },
  { id: 'lane-carrier',
    route: [[22,14.80],[27.4,14.87],[24.3,14.95]] },
  { id: 'porter', route: [[-2.6, -6], [1.85, -5.6], [2.46, 3.75], [1.18, 8.4], [-2.7, 8.15], [-2.75, 1.25]] },
  { id: 'shopper', route: [[-9, 7.7], [-8.5, 2], [-8.7, -4.5], [-10.45, -5.8], [-11.0, 2.15], [-10.6, 7.4]] },
  { id: 'journeyman', route: [[10.05, -6], [8.75, -2.7], [8.9, 3.1], [10.6, 7.6], [11.65, 2]] },
]

const appearances: Record<string, MarketAppearance> = {
  'gate-guard-left': { face: [.12,.01,.07], cape: 0x576270, tunic: 0x525f65, hair: 0x4a392d, hat: 'helmet', stern: true, size: [1.08, 1.06, 1.12] },
  'gate-guard-right': { face: [.2,-.004,-.09], cape: 0x804745, tunic: 0x858d91, hair: 0x39251e, hat: 'helmet', stern: true, size: [1.01, 1.025, 1.06] },
  clothier: { dress: true, face: [-.21,-.006,.08], cape: 0x80645b, tunic: 0x564466, hair: 0x713c26, hat: 'hood', size: [.84, .99, .87] },
  fishmonger: { face: [0,0,0], cape: 0x9f9f9f, tunic: 0xbababa, hair: 0xffffff, size: [1, 1, 1] },
  weaver: { dress: true, face: [-.14,.004,-.06], cape: 0x738087, tunic: 0x655341, hair: 0x633f24, hat: 'cap', size: [.85, .98, .85] },
  monk: { face: [0, 0, 0], cape: 0x634f3c, tunic: 0x634f3c, hair: 0xffffff, size: [1.01, 1.025, .97] },
  guardian: { habit: 'guardian', face: [.08, .004, .05], cape: 0x6a543e, tunic: 0x91765b, hair: 0xffffff, size: [1, 1.04, 1] },
  sacristan: { habit: 'brother', face: [-.12, -.006, .05], cape: 0x55473c, tunic: 0x725b46, hair: 0xffffff, size: [.91, .98, .91] },
  abbess: { habit: 'abbess', dress: true, face: [.12, .006, .05], cape: 0x4e4b44, tunic: 0xc4b8a0, hair: 0xffffff, size: [.9, 1, .92] },
  sister: { habit: 'sister', dress: true, face: [-.12, -.006, .05], cape: 0x827866, tunic: 0xb4a58f, hair: 0xffffff, size: [.86, .95, .88] },
  cook: { face: [.22,.015,.05], cape: 0xae7545, tunic: 0x744b35, hair: 0x57331c, size: [1.10, .99, 1.12] },
  potter: { face: [-.05,.021,-.03], cape: 0x566a83, tunic: 0x9e654a, hair: 0x7b5e3d, hat: 'cap', size: [.98, 1.01, .97] },
  'fruit-seller': { dress: true, face: [-.26,-.01,.12], cape: 0xb18c92, tunic: 0x53705c, hair: 0x69452e, hat: 'hood', size: [.96, .91, 1.0] },
  'lane-resident': { face: [-.17,.01,-.12], cape: 0x6e6652, tunic: 0x43555f, hair: 0x46352d, hat: 'hood', size: [.92, .96, .99] },
  'lane-carrier': { face: [.16,.018,.12], cape: 0x78886a, tunic: 0x895b35, hair: 0x67402c, size: [1.1, 1.045, 1.10] },
  porter: { face: [.24,.002,.04], cape: 0x854a37, tunic: 0x536979, hair: 0x573d2e, hat: 'cap', size: [1.13, 1.04, 1.12] },
  shopper: { dress: true, face: [-.20,.005,.02], cape: 0x566880, tunic: 0x735c68, hair: 0x9d603d, hat: 'hood', size: [.97, .91, .98] },
  journeyman: { face: [-.08,.012,-.13], cape: 0xaa9565, tunic: 0x4b5950, hair: 0xbd8256, size: [.93, 1.02, .91] },
}

export function createMarketPeople(scene: THREE.Scene, targets: THREE.Mesh[], obstacles: THREE.Box3[],
  characters: MarketCharacters, speaking: (id: string) => boolean) {
  const labelGeometry = new THREE.BoxGeometry(0.46, 1.73, 0.41)
  const targetMaterial = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })

  function outfit(spec: PersonSpec) {
    const { person, shadow, pose } = characters(appearances[spec.id], () => speaking(spec.id), spec.id)
    const target = new THREE.Mesh(labelGeometry, targetMaterial)
    target.position.y = 0.88
    target.userData.exhibitId = spec.id
    person.add(target)
    targets.push(target)
    person.position.set(spec.route[0][0], spec.height ?? 0, spec.route[0][1])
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
    actor.bounds.min.set(x - halfWidth, actor.spec.height ?? 0, z - 0.21)
    actor.bounds.max.set(x + halfWidth, (actor.spec.height ?? 0) + 1.75 * actor.person.scale.y, z + 0.21)
  }
  actors.forEach(updateBounds)
  const step = new THREE.Vector3()
  return (delta: number, viewer: THREE.Vector3) => {
    for (const actor of actors) {
      const position = actor.person.position
      const greetingDistance = actor.spec.id === 'fishmonger' ? 2.65 : 1.85
      const isClose = Math.hypot(viewer.x - position.x, viewer.z - position.z) < greetingDistance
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
        const alignment = Math.max(0, Math.cos(direction - actor.person.rotation.y))
        const speed = 1.02 * alignment * (.15 + .85 * actor.walking)
        position.addScaledVector(step, Math.min(distance, delta * speed) / distance)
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
      position.y = (actor.spec.height ?? 0) + actor.pose(actor.phase, actor.walking, isClose, delta)
      actor.shadow.position.set(position.x, 0.006, position.z)
      updateBounds(actor)

    }
  }
}
