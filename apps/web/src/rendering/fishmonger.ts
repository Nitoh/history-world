import { makeGarmentFinish } from './market-clothing'
import { marketStride } from './market-stride'
import { conventMotion } from './convent-motion'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { fitGuardArmour } from './market-armour'
import asset from '../assets/fishmonger/villager.glb?url'

import bartenderUrl from '../assets/fishmonger/bartender.glb?url'
import monkUrl from '../assets/fishmonger/monk.glb?url'
import elderUrl from '../assets/fishmonger/oldlady.glb?url'

export interface MarketAppearance {
  face: [number, number, number]
  dress?: boolean
  habit?: 'guardian' | 'brother' | 'abbess' | 'sister'
  stern?: boolean
  cape: number
  tunic: number
  hair: number
  hat?: 'cap' | 'hood' | 'helmet'
  size: [number, number, number]
}

export async function loadMarketCharacters() {
  const loader = new GLTFLoader()
  const [{ scene: template, animations }, bartender, elder, monk] = await Promise.all([asset, bartenderUrl, elderUrl, monkUrl].map(url => loader.loadAsync(url)))
  const finishGarment = makeGarmentFinish()
  const walk = THREE.AnimationClip.findByName(animations, 'walk')
  if (!walk) throw new Error('Missing market character walk animation')
  return (look: MarketAppearance, speaking: () => boolean, id: string) => {
    const brother = id === 'monk' || look.habit === 'guardian' || look.habit === 'brother'
    if (look.dress || brother) {
      const older = id === 'weaver' || id === 'fruit-seller' || look.habit === 'abbess'
      const selected = brother ? monk : older ? elder : bartender
      const model = clone(selected.scene)
      const bounds = new THREE.Box3().setFromObject(model, true)
      const scale = 1.72 / (bounds.max.y - bounds.min.y)
      model.scale.set(scale * look.size[0], scale * look.size[1], scale * look.size[2])
      model.position.y = -bounds.min.y * model.scale.y
      const person = new THREE.Group()
      person.add(model)
      model.updateMatrixWorld(true)
      const other = id === 'shopper' || id === 'fruit-seller' || look.habit === 'sister'
      const head = model.getObjectByName(older ? 'head' : 'Head')
      const headBase = head?.getWorldPosition(new THREE.Vector3())
      model.traverse(node => {
        if (!(node instanceof THREE.SkinnedMesh)) return
        const material = (node.material as THREE.MeshStandardMaterial).clone()
        if (material.map) material.map.anisotropy = 8
        if (brother && material.name === 'Hair') {
          const grey = id === 'guardian' ? .78 : id === 'sacristan' ? .35 : .05
          material.emissive.setRGB(grey*.09,grey*.077,grey*.063)
          material.color.setHex(id === 'sacristan' ? 0x97633e : 0xffffff)
        }
        if (material.name === 'Body') material.color.setHex(look.tunic)
        material.roughness = Math.max(material.roughness, .78)
        node.material = material
        node.frustumCulled = false
        node.receiveShadow = false
        if (look.habit === 'abbess' && material.name === 'Oldady') {
          material.onBeforeCompile = shader => {
            shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
              #include <map_fragment>
              float dyedWool = smoothstep(.0008,.009,diffuseColor.b - diffuseColor.g)
                * smoothstep(.004,.023,diffuseColor.r - diffuseColor.g);
              vec3 linen = vec3(.60,.54,.44) * (0.65 + dot(diffuseColor.rgb,vec3(.3,.5,.2)));
              diffuseColor.rgb = mix(diffuseColor.rgb, linen, dyedWool);
            `)
          }
        }
        if (look.habit && material.name === 'Monk-Body') material.color.setHex(look.tunic).lerp(new THREE.Color(0xffffff), .45)
        if (!headBase) return
        const geometry = node.geometry.clone()
        const points = geometry.getAttribute('position')
        const inverse = node.matrixWorld.clone().invert()
        const point = new THREE.Vector3()
        for (let i = 0; i < points.count; i++) {
          point.fromBufferAttribute(points, i).applyMatrix4(node.matrixWorld)
          const dy = (point.y - headBase.y) / look.size[1]
          const front = THREE.MathUtils.smoothstep(point.z - headBase.z, .02, .095)
          const cheek = Math.exp(-((dy - .077) ** 2) / .0015)
          const jaw = Math.exp(-((dy - .035) ** 2) / .0008)
          if (brother) {
            // Bring the shoulder girdle out and reduce the oversized head above the neck.
            const shoulder = Math.exp(-((dy + .23) ** 2) / .015)
            const skull = THREE.MathUtils.smoothstep(dy, .025, .105)
            point.x *= 1 + shoulder * .07 - skull * .065 + front * (jaw * look.face[0] + cheek * look.face[2])
            point.z += front * cheek * look.face[1] * 2.2
            point.y -= skull * .014
            if (material.name === 'Monk-Head' || material.name === 'Hair') {
              const brow = Math.exp(-((dy-.118)**2)/.00065)
              const chin = Math.exp(-((dy-.028)**2)/.0012)
              const bridge = Math.exp(-((point.x-headBase.x)**2)/.00018)
              const elder = id === 'guardian' ? 1 : id === 'sacristan' ? -.75 : 0
              point.x += (point.x-headBase.x)*elder*(.14*chin-.10*cheek)
              point.z += front*elder*(.017*brow+.022*bridge*cheek+.012*chin)
              point.y -= elder*(chin*.014+brow*.006)
            }
            // Tailor the hanging habit about the hips. Preserve sleeves, wrists and face.
            if (material.name === 'Monk-Body') {
              const h = point.y / look.size[1]
              const center = 1 - THREE.MathUtils.smoothstep(Math.abs(point.x), .18, .32)
              const belt = Math.exp(-((h - 1.02) ** 2) / .062)
              point.x *= 1 - center * (.15 * belt + .06)
              point.z *= 1 - center * (.30 * belt + .09)
              const skirt = (1 - THREE.MathUtils.smoothstep(h,.45,.95)) * center
              const pleat = .011 * Math.cos(9 * Math.atan2(point.x,point.z)) * skirt
              const radius = Math.max(.001,Math.hypot(point.x,point.z))
              point.x += pleat * point.x / radius
              point.z += pleat * point.z / radius
            }
          }
          point.x *= 1 + front * (other ? .25 * jaw - .10 * cheek : .14 * cheek - .18 * jaw)
          point.z += (other ? .017 : -.009) * front * cheek * Math.exp(-(point.x ** 2) / .0006)
          point.applyMatrix4(inverse)
          points.setXYZ(i, point.x, point.y, point.z)
        }
        if (material.name === 'Body' || material.name === 'Monk-Body') {
          const cloth = new Float32Array(points.count * 3)
          for (let i=0;i<points.count;i++) {
            point.fromBufferAttribute(points,i).applyMatrix4(node.matrixWorld)
            point.toArray(cloth,i*3)
          }
          geometry.setAttribute('garmentRest',new THREE.BufferAttribute(cloth,3))
          finishGarment(material)
        }
        geometry.computeVertexNormals()
        node.geometry = geometry
      })
      if (look.habit && !brother && head && headBase) {
        const veil = new THREE.PlaneGeometry(1, 1, 28, 15)
        const points = veil.getAttribute('position')
        for (let i = 0; i < points.count; i++) {
          const angle = 1.10 + (points.getX(i) + .5) * (2 * Math.PI - 2.20)
          const drop = .5 - points.getY(i)
          const spread = .011 + .096 * Math.sin(Math.min(1, drop * 2.7) * Math.PI * .5) + drop * .039
          points.setXYZ(i, Math.sin(angle) * spread, .158 - drop * (look.habit === 'abbess' ? .36 : .29),
            Math.cos(angle) * spread * .84 - .035)
        }
        veil.computeVertexNormals()
        const veilMesh = new THREE.Mesh(veil, new THREE.MeshStandardMaterial({
          color: look.cape, roughness: .98, side: THREE.DoubleSide,
        }))
        veilMesh.position.copy(headBase)
        person.add(veilMesh)
        person.updateMatrixWorld(true)
        head.attach(veilMesh)
      }
      const stance = conventMotion(model, older, other, id, speaking)
      const stride = marketStride(template, walk, model, older)
      function pose(phase: number, moving: number, close: boolean, dt: number) {
        const rise = stance(phase, moving * .18, close, dt)
        stride(dt, moving)
        return rise
      }
      return { person, shadow: new THREE.Group(), pose }
    }
    const person = new THREE.Group()
    const character = clone(template)
    character.scale.set(...look.size)
    person.add(character)
    character.updateMatrixWorld(true)
    character.traverse(object => {
      if (!(object instanceof THREE.SkinnedMesh)) return
      const material = (object.material as THREE.MeshStandardMaterial).clone()
      if (material.map) material.map.anisotropy = 8
      if (look.hair !== 0xffffff) material.onBeforeCompile = shader => {
        shader.uniforms.capeDye = { value: new THREE.Color(look.cape) }
        shader.uniforms.tunicDye = { value: new THREE.Color(look.tunic) }
        shader.uniforms.hairDye = { value: new THREE.Color(look.hair) }
        shader.vertexShader = 'varying float garmentHeight;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>', '#include <begin_vertex>\n garmentHeight = position.y;')
        shader.fragmentShader = 'varying float garmentHeight; uniform vec3 capeDye, tunicDye, hairDye;\n' +
          shader.fragmentShader.replace('#include <map_fragment>', `
            #include <map_fragment>
            vec3 original = diffuseColor.rgb;
            float wool = smoothstep(-.012,.035,original.g-original.r)
              * smoothstep(1.02,1.15,garmentHeight)*(1.0-smoothstep(1.43,1.50,garmentHeight));
            float leather = smoothstep(.018,.085,original.r-original.g)
              * smoothstep(.61,.73,garmentHeight)*(1.0-smoothstep(1.10,1.18,garmentHeight));
            float hair = smoothstep(1.54,1.67,garmentHeight);
            float luminance = dot(original,vec3(.2126,.7152,.0722));
            diffuseColor.rgb = mix(original, capeDye*luminance*3.0,wool);
            diffuseColor.rgb = mix(diffuseColor.rgb,tunicDye*luminance*2.0,leather);
            diffuseColor.rgb = mix(diffuseColor.rgb,original*hairDye,hair*.8);
          `)
      }
      if (look.stern) {
        // Refinish the visible gambeson, hood and leggings continuously on the skinned mesh.
        material.onBeforeCompile = shader => {
          shader.vertexShader = 'varying float armourHeight;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>', '#include <begin_vertex>\narmourHeight = position.y;')
          shader.fragmentShader = 'varying float armourHeight;\n' + shader.fragmentShader.replace(
            '#include <map_fragment>', `#include <map_fragment>
            float value = dot(diffuseColor.rgb,vec3(.299,.587,.114));
            float cloth = smoothstep(.13,.23,armourHeight)*(1.0-smoothstep(1.45,1.49,armourHeight));
            diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.21,.225,.23)*(.28+value*1.5),cloth);`)
        }
      }
      {
        const geometry = object.geometry.clone()
        const points = geometry.getAttribute('position')
        for (let i = 0; i < points.count; i++) {
          const x = points.getX(i), y = points.getY(i), z = points.getZ(i)
          const face = THREE.MathUtils.smoothstep(z, .046, .14)
          const jaw = face * Math.exp(-((y - 1.51) ** 2) / .004)
          const [jawWidth, noseDepth, cheekWidth] = look.face
          const cheeks = face * Math.exp(-((y - 1.59) ** 2) / .002)
          const nose = cheeks * Math.exp(-(x * x) / .001)
          points.setX(i, x * (1 + jawWidth * jaw + cheekWidth * cheeks))
          points.setZ(i, z + noseDepth * nose)
          if (look.stern) {
            const corners = face * Math.exp(-((Math.abs(x) - .034) ** 2) / .00035 - ((y - 1.535) ** 2) / .00035)
            points.setY(i, y - .018 * corners)
          }
        }
        object.geometry = geometry
      }
      object.material = material
      object.frustumCulled = false
      // The market shadow atlas is too coarse for small, moving facial features.
      object.receiveShadow = false
    })
    const head = character.getObjectByName('Head')!
    if (look.hat === 'helmet') {
      fitGuardArmour(person, character, look.size, look.cape)
    } else if (look.hat) {
      const crown = .166
      const profile = [[.027, 0], [crown, 0], [crown, .018], [crown * .94, .040],
        [crown * .91, .125], [crown * .62, .182], [0, .203]]
      const hat = new THREE.Mesh(new THREE.LatheGeometry(
        profile.map(([r, y]) => new THREE.Vector2(r, y)), 32),
      new THREE.MeshStandardMaterial({
        color: look.cape, roughness: .94,
        side: THREE.DoubleSide,
      }))
      hat.position.set(0, 1.648 * look.size[1], -.006)
      hat.scale.set(look.size[0], look.size[1], look.size[2] * 1.09)
      person.add(hat)
      person.updateMatrixWorld(true)
      head.attach(hat)
    }
    const mixer = new THREE.AnimationMixer(character)
    const walking = mixer.clipAction(walk).play()
    function joint(name: string, axis: THREE.Vector3) {
      const bone = character.getObjectByName(name)!
      const bind = bone.quaternion.clone()
      const local = axis.applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion()).invert())
      const offset = new THREE.Quaternion()
      const rest = new THREE.Quaternion()
      return (angle: number, weight: number) => {
        rest.copy(bind).multiply(offset.setFromAxisAngle(local, angle))
        bone.quaternion.slerp(rest, weight)
      }
    }
    const nod = joint('Head', new THREE.Vector3(1, 0, 0))
    const lean = joint('Spine', new THREE.Vector3(1, 0, 0))
    const upperLeft = joint('LeftArm', new THREE.Vector3(0, 0, 1))
    const upperRight = joint('RightArm', new THREE.Vector3(0, 0, 1))
    const gesture = joint('RightForeArm', new THREE.Vector3(1, 0, 0))
    const balance = joint('LeftForeArm', new THREE.Vector3(1, 0, 0))
    let attention = 0
    let conversation = 0
    const shadow = new THREE.Group()
    function pose(phase: number, stride: number, near: boolean, delta: number) {
      attention = THREE.MathUtils.damp(attention, Number(near), 3, delta)
      conversation = THREE.MathUtils.damp(conversation, Number(speaking()), 4, delta)
      walking.setEffectiveWeight(stride)
      mixer.update(delta)
      const idle = 1 - stride
      const speech = (look.stern ? .25 : 1) * conversation * (.5 + .5 * Math.sin(phase * 1.65))
      nod(.18 * (1 - attention) + .025 * Math.sin(phase) + speech * .045, idle)
      lean(.065 * (1 - attention) + .009 * Math.sin(phase * .7), idle)
      upperLeft(-.44, idle)
      upperRight(.40, idle)
      gesture(-.40 - .44 * speech, idle)
      balance(-.24, idle)
      return 0
    }
    pose(0, 0, false, 0)
    return { person, shadow, pose }
  }
}

export type MarketCharacters = Awaited<ReturnType<typeof loadMarketCharacters>>
