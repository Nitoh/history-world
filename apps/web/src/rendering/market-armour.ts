import * as THREE from 'three'

// A kettle hat and mixed plate protection. Geometry is authored in the game.
export function fitGuardArmour(person: THREE.Group, character: THREE.Object3D, size: [number, number, number], heraldry: number) {
  const steel = new THREE.MeshStandardMaterial({ color: 0x798589, roughness: .33, metalness: .67 })
  const edges = new THREE.MeshStandardMaterial({ color: 0xa8b1b0, roughness: .39, metalness: .63 })
  const lining = new THREE.MeshStandardMaterial({ color: 0x3d3e3b, roughness: .91 })
  const straps = new THREE.MeshStandardMaterial({ color: 0x543f30, roughness: .85 })
  const badge = new THREE.MeshStandardMaterial({ color: heraldry, roughness: .85 })

  function part(geometry: THREE.BufferGeometry, material: THREE.Material, bone: string, x: number, y: number, z: number) {
    const object = new THREE.Mesh(geometry, material)
    object.position.set(x * size[0], y * size[1], z * size[2])
    object.scale.set(...size)
    person.add(object)
    person.updateMatrixWorld(true)
    character.getObjectByName(bone)?.attach(object)
    return object
  }

  const profile = [[.145, -.007], [.238, -.035], [.247, -.021], [.238, -.008], [.164, .027],
    [.157, .105], [.116, .158], [.053, .181], [0, .183]]
  part(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 48),
    steel, 'Head', 0, 1.65, -.017).scale.z *= 1.10
  const lip = part(new THREE.TorusGeometry(.242, .007, 8, 48), edges, 'Head', 0, 1.626, -.017)
  lip.rotateX(Math.PI / 2)
  lip.scale.y *= 1.10
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5
    part(new THREE.SphereGeometry(.008, 8, 6), edges, 'Head',
      .169 * Math.sin(angle), 1.681, .185 * Math.cos(angle) - .017)
  }

  const chest = new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, .37, 2.39)
  chest.scale(.245, .275, .163)
  part(chest, steel, 'Spine', 0, 1.159, .024)
  const back = new THREE.LatheGeometry([[.19,-.24],[.213,-.17],[.267,.08],[.22,.185],[.132,.219]]
    .map(([r,y])=>new THREE.Vector2(r,y)),32,Math.PI*.46,Math.PI*1.08)
  back.scale(1,1,.88)
  part(back, steel, 'Spine', 0, 1.19, -.012)
  for (const side of [-1,1]) {
    const strap = part(new THREE.BoxGeometry(.058,.27,.019),straps,'Spine',side*.151,1.26,-.199)
    strap.rotateZ(side*.15)
    part(new THREE.BoxGeometry(.067,.034,.025),edges,'Spine',side*.157,1.23,-.211)
  }
  for (const y of [.99, .925, .86]) {
    part(new THREE.CylinderGeometry(.19, .219, .085, 26, 1, true), steel, 'Spine', 0, y, .009).scale.z *= .72
  }
  part(new THREE.BoxGeometry(.085, .1, .016), badge, 'Spine', -.07, 1.23, .184)
  for (const side of [-1, 1]) {
    const arm = side < 0 ? 'RightArm' : 'LeftArm'
    const shin = side < 0 ? 'RightLeg' : 'LeftLeg'
    const shoulder = new THREE.SphereGeometry(1, 16, 12, 0, Math.PI * 2, 0, Math.PI * .73)
    shoulder.scale(.122, .115, .152)
    part(shoulder, steel, arm, side * .214, 1.304, 0)
    for (const y of [1.02, 1.26]) {
      part(new THREE.SphereGeometry(.012, 8, 6), edges, 'Spine', side * .145, y, .149)
    }
    const greave = new THREE.CylinderGeometry(.092, .067, .31, 14, 1, true)
    greave.scale(1, 1, .84)
    part(greave, steel, shin, side * .111, .32, .012)
    const belt = new THREE.CylinderGeometry(.094, .094, .029, 14, 1, true)
    part(belt, straps, shin, side * .111, .417, .012).scale.z *= .89
  }
  part(new THREE.CylinderGeometry(.126, .126, .077, 24, 1, true), lining,
    'Head', 0, 1.49, -.034).scale.z *= .79
}
