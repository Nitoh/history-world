import * as THREE from 'three'

import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import modelUrl from '../assets/portrait/LeePerrySmith.glb?url'
import skinUrl from '../assets/portrait/Map-COL.jpg'
import reliefUrl from '../assets/portrait/Infinite-Level_02_Tangent_SmoothUV.jpg'

export async function loadPortrait() {
  const gltf = await new GLTFLoader().loadAsync(modelUrl)
  const bust = gltf.scene.getObjectByName('LeePerrySmith') as THREE.Mesh
  const geometry = bust.geometry
  const position = geometry.getAttribute('position')
  const indices = geometry.getIndex()!
  const head = []
  for (let i = 0; i < indices.count; i += 3) {
    const triangle = [indices.getX(i), indices.getX(i + 1), indices.getX(i + 2)]
    if (triangle.some(v => position.getY(v) > -1.45)) head.push(...triangle)
  }
  geometry.setIndex(head)
  return geometry
}

export interface PersonAppearance {
  shade: number
  hood: boolean
  guard?: boolean
  height?: number
  build?: number
  age?: number
}

export function createPeopleRenderer(dark: THREE.Material, leather: THREE.Material, portrait: THREE.BufferGeometry) {
  const ellipsoid = new THREE.SphereGeometry(1, 22, 15)
  const loader = new THREE.TextureLoader()
  const complexion = loader.load(skinUrl)
  complexion.colorSpace = THREE.SRGBColorSpace
  const pores = loader.load(reliefUrl)
  const iron = new THREE.MeshStandardMaterial({ color: 0x728084, roughness: 0.54, metalness: 0.53 })
  const trim = new THREE.MeshStandardMaterial({ color: 0x9f815f, roughness: 0.9 })

  const sclera = new THREE.MeshStandardMaterial({color:0xc6b8a6,roughness:.42})
  const pupil = new THREE.MeshStandardMaterial({color:0x211b17,roughness:.24})
  const highlight = new THREE.MeshBasicMaterial({color:0xeee1c9})
  function sleeve(parent: THREE.Group, cloth: THREE.Material, profile: number[][], side: number) {
    const geo = new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r,y)),24)
    const v = geo.getAttribute('position')
    for (let i=0;i<v.count;i++) {
      const y=v.getY(i)
      const angle=Math.atan2(v.getZ(i),v.getX(i))
      const wrinkle=1+.035*Math.cos(7*angle+y*20)
      v.setXYZ(i,v.getX(i)*wrinkle-side*y*.13,y,v.getZ(i)*.88*wrinkle-y*.045)
    }
    geo.computeVertexNormals()
    parent.add(new THREE.Mesh(geo,cloth))
  }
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

  function personModel(spec: PersonAppearance, wardrobe: THREE.MeshStandardMaterial) {
    const person = new THREE.Group()
    const age = spec.age ?? 0.35
    const cloth = wardrobe.clone()
    cloth.bumpMap = weave
    cloth.bumpScale = 0.0018
    const skin = new THREE.MeshStandardMaterial({ color: spec.shade, roughness: 0.88 })


    const coatGeometry = new THREE.LatheGeometry([
      [0, 0.62], [0.225, 0.62], [0.224, 0.65], [0.195, 0.75],
      [0.164,0.84],[0.142,0.97],[0.143,1.045],[0.158,1.14],[0.177,1.23],[0.185,1.30],[0.188,1.345],[0.153,1.376],[0.097,1.404],[0.075,1.42], [0, 1.42],
    ].map(([x, y]) => new THREE.Vector2(x, y)), 38)
    const folds = coatGeometry.getAttribute('position')
    for (let index = 0; index < folds.count; index++) {
      const x = folds.getX(index), y = folds.getY(index), z = folds.getZ(index)
      const angle = Math.atan2(z, x)
      const hem = Math.max(0, 1 - (y - 0.62) / 0.36)
      const strength = 1 + (0.040 + hem * 0.07) * Math.cos(angle * 9 + y * 11)
        + hem * 0.034 * Math.sin(angle * 15 - y * 12)
      folds.setXYZ(index, x * strength, y + hem * Math.cos(angle * 5) * 0.012, z * strength + Math.exp(-((y-1.22)**2)/.013)*.019*Math.max(0,Math.sin(angle)) - .009*Math.exp(-((y-1.03)**2)/.008))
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
    const face = new THREE.MeshStandardMaterial({map: complexion, normalMap: pores,
      color: new THREE.Color(0xffffff).lerp(new THREE.Color(spec.shade), 0.18), roughness: 0.76})
    const head = new THREE.Mesh(portrait, face)
    head.scale.set(0.049 * (0.95 + age * 0.1), 0.049, 0.049)
    head.position.set(0.005, 1.54, -0.019)
    head.receiveShadow = true
    person.add(head)
    // Fit the visible eye opening to the scan surface at each socket.
    const eyes: THREE.Group[] = []
    const iris = new THREE.MeshStandardMaterial({color: age > .4 ? 0x544433 : 0x536251, roughness:.37})
    for (const side of [-1,1]) {
      const x = side*.63-.07, y=1.54
      const ray = new THREE.Raycaster(new THREE.Vector3(x,y,5),new THREE.Vector3(0,0,-1))
      const surface = ray.intersectObject(new THREE.Mesh(portrait,face),false)[0]
      if (!surface) continue
      const opening = new THREE.Group()
      opening.position.set(x,y,surface.point.z+.025)
      opening.rotation.y = side*.19
      head.add(opening)
      shape(opening,sclera,0,0,0,.257,.090,.078)
      shape(opening,iris,0,0,.064,.086,.087,.025)
      shape(opening,pupil,0,0,.085,.04,.046,.012)
      shape(opening,highlight,-.031,.037,.099,.015,.012,.006)
      eyes.push(opening)
    }
    const headdress = wardrobe.clone()
    headdress.color.set(spec.hood ? 0xdbcdb6 : spec.shade).multiplyScalar(spec.hood ? 1 : 0.65)
    headdress.side = THREE.DoubleSide
    if (spec.hood) {
      // A linen veil falls from the crown and leaves a shaped opening around the cheeks.
      const veil = new THREE.PlaneGeometry(1, 1, 36, 16)
      const v = veil.getAttribute('position')
      for (let i = 0; i < v.count; i++) {
        const t = .5-v.getY(i), u = v.getX(i)+.5
        const a = .90 + u*(2*Math.PI-1.80)
        const radius = .076 + .045*t + .007*t*Math.cos(13*a)
        v.setXYZ(i,Math.sin(a)*radius,1.713-t*(.228+.055*Math.sin(a/2)),
          -.008+Math.cos(a)*radius)
      }
      veil.computeVertexNormals()
      person.add(new THREE.Mesh(veil, headdress))
    }
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.122, 24, 16, 0, Math.PI * 2, 0, spec.hood ? 1.42 : 1.33), headdress)
    hat.scale.set(0.85, spec.hood ? 0.72 : 0.77, 0.91)
    hat.position.set(0, 1.665, -0.016)
    hat.castShadow = true
    if (spec.guard) {
      const helmetProfile=[[.158,1.635],[.162,1.644],[.121,1.676],[.108,1.695],
        [.10,1.73],[.078,1.76],[.043,1.78],[0,1.789]]
      const steel=iron.clone()
      steel.side=THREE.DoubleSide
      const helmet=new THREE.Mesh(new THREE.LatheGeometry(
        helmetProfile.map(([r,y])=>new THREE.Vector2(r,y)),48),steel)
      helmet.scale.z=1.07
      helmet.position.z=-.014
      person.add(helmet)
      shape(person, iron, 0, 1.19, 0.065, 0.177, 0.20, 0.075)
      const shield = shape(person, leather, -0.245, 0.93, 0.145, 0.168, 0.275, 0.055)
      shield.rotation.z = -0.15
      shape(person, iron, -0.245, 0.96, 0.20, 0.047, 0.045, 0.025)
      hat.geometry.dispose()
    } else person.add(hat)
    if (spec.hood) {
      const wrap = new THREE.LatheGeometry([[0.075,1.49],[0.086,1.46],[0.116,1.42],
        [0.171,1.39],[0.21,1.34],[0.202,1.31]].reverse().map(([x,y]) => new THREE.Vector2(x,y)), 48)
      const drape = wrap.getAttribute('position')
      for (let i = 0; i < drape.count; i++) {
        const angle = Math.atan2(drape.getX(i), drape.getZ(i))
        const weight = Math.max(0, (1.48 - drape.getY(i)) / 0.17)
        const fold = 1 + 0.045 * weight * Math.sin(9 * angle)
        drape.setXYZ(i, drape.getX(i) * fold * 1.14, drape.getY(i) - weight * 0.07 * Math.cos(angle) ** 4,
          drape.getZ(i) * 0.85 * fold)
      }
      wrap.computeVertexNormals()
      person.add(new THREE.Mesh(wrap, headdress))

    }

    const arms: THREE.Group[] = []
    const legs: THREE.Group[] = []
    const elbows: THREE.Group[] = []
    const knees: THREE.Group[] = []
    for (const side of [-1, 1]) {
      const arm = limb(person, side * 0.177, 1.30)
      arm.rotation.z = side * 0.10
      sleeve(arm,cloth,[[-.26,.046],[-.21,.051],[-.14,.061],[-.065,.07],[-.012,.066],[.03,.048],[.05,.012]],side)
      const elbow = limb(arm, side * 0.044, -0.245)
      sleeve(elbow,cloth,[[-.18,.037],[-.14,.039],[-.08,.048],[-.025,.052],[.017,.044]],side)
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.043, 0.027, 18), trim)
      cuff.position.set(side * 0.010, -0.175, 0.023)
      elbow.add(cuff)
      shape(elbow, skin, side * 0.010, -0.211, 0.027, 0.029, 0.038, 0.017)
      for (let digit = 0; digit < 4; digit++) {
        shape(elbow, skin, side * (0.01 + (digit - 1.5) * 0.012), -0.25, 0.031,
          0.0065, 0.021 - Math.abs(digit - 1) * 0.0025, 0.007)
      }
      shape(elbow, skin, -side * 0.016, -0.223, 0.044, 0.009, 0.021, 0.009)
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
      const cycle = THREE.MathUtils.euclideanModulo(phase + age*5, 10.7)
      const openness = cycle < .36 ? .10+.90*Math.abs(cycle/.18-1) : 1
      for (const eye of eyes) eye.scale.y=openness
      head.rotation.y=.026*Math.sin(phase*.41)
      head.rotation.x=.013*Math.sin(phase*.63)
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
