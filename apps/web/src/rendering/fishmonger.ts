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
        if (material.name === 'Body') material.color.setHex(look.tunic)
        material.roughness = Math.max(material.roughness, .78)
        node.material = material
        node.frustumCulled = false
        node.receiveShadow = false
        if (look.habit === 'abbess' && material.name === 'Oldady') {
          material.onBeforeCompile = shader => {
            shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
              #include <map_fragment>
              float dyedWool = smoothstep(.012,.10,diffuseColor.b - diffuseColor.g)
                * smoothstep(.025,.13,diffuseColor.r - diffuseColor.g);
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
            point.x *= 1 + shoulder * .085 - skull * .045
            point.y -= skull * .014
          }
          point.x *= 1 + front * (other ? .25 * jaw - .10 * cheek : .14 * cheek - .18 * jaw)
          point.z += (other ? .017 : -.009) * front * cheek * Math.exp(-(point.x ** 2) / .0006)
          point.applyMatrix4(inverse)
          points.setXYZ(i, point.x, point.y, point.z)
        }
        node.geometry = geometry
      })
      if (look.habit && !brother && head && headBase) {
        const veil = new THREE.PlaneGeometry(1, 1, 28, 15)
        const points = veil.getAttribute('position')
        for (let i = 0; i < points.count; i++) {
          const angle = 1.10 + (points.getX(i) + .5) * (2 * Math.PI - 2.20)
          const drop = .5 - points.getY(i)
          const spread = .018 + .122 * Math.sin(Math.min(1, drop * 1.8) * Math.PI * .5) + drop * .055
          points.setXYZ(i, Math.sin(angle) * spread, .19 - drop * (look.habit === 'abbess' ? .39 : .32),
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
      const activeJoints = new Map<THREE.Object3D, THREE.Quaternion>()
      const joint = (name: string, axis = new THREE.Vector3(1, 0, 0)) => {
        const bone = model.getObjectByName(name)
        const rest = bone?.quaternion.clone()
        if (!bone || !rest) return () => {}
        axis.applyQuaternion(bone.getWorldQuaternion(new THREE.Quaternion()).invert())
        activeJoints.set(bone, rest)
        const rotation = new THREE.Quaternion()
        return (angle: number) => bone.quaternion.multiply(rotation.setFromAxisAngle(axis, angle))
      }
      const left = joint(older ? 'thighL' : 'UpLeg_L')
      const right = joint(older ? 'thighR' : 'UpLeg_R')
      const kneeLeft = joint(older ? 'shinL' : 'Leg_L')
      const kneeRight = joint(older ? 'shinR' : 'Leg_R')
      const armLeft = joint(older ? 'upper_armL' : 'Arm_L', new THREE.Vector3(0, 0, 1))
      const armRight = joint(older ? 'upper_armR' : 'Arm_R', new THREE.Vector3(0, 0, 1))
      const nod = joint(older ? 'head' : 'Head')
      const forearmLeft = joint(older ? 'forearmL' : 'ForeArm_L')
      const forearmRight = joint(older ? 'forearmR' : 'ForeArm_R')
      const lean = joint(older ? 'chest' : 'Spine1')
      const swingLeft = joint(older ? 'upper_armL' : 'Arm_L')
      const swingRight = joint(older ? 'upper_armR' : 'Arm_R')
      const hips = joint(older ? 'hips' : 'Hips', new THREE.Vector3(0, 0, 1))
      const lookTowards = joint(older ? 'neck' : 'Neck', new THREE.Vector3(0, 1, 0))
      let gait = 0
      let attention = 0
      let conversation = 0
      const pose = (phase: number, walking: number, close: boolean, delta: number) => {
        for (const [bone, rest] of activeJoints) bone.quaternion.copy(rest)
        gait += delta * 8.9
        attention = THREE.MathUtils.damp(attention, Number(close), 5, delta)
        conversation = THREE.MathUtils.damp(conversation, Number(speaking()), 4, delta)
        const stride = Math.sin(gait) * walking * (older ? .24 : .34)
        const sway = Math.cos(gait) * walking
        const breathe = Math.sin(phase * .55)
        const gesture = conversation * (.55 + .45 * Math.sin(phase * 1.35))
        left(stride)
        right(-stride)
        kneeLeft(Math.max(0, stride) * 1.4)
        kneeRight(Math.max(0, -stride) * 1.4)
        swingLeft(-stride * .5)
        swingRight(stride * .52)
        armLeft((older ? -.18 : -.57) - sway * .07 - gesture * .08)
        armRight((older ? .18 : .57) - sway * .07 + gesture * .16)
        forearmLeft(-.11 - Math.max(0, stride) * .35 - gesture * .24)
        forearmRight(-.13 + Math.min(0, stride) * .38 - gesture * .44)
        hips(sway * .046 + breathe * .014)
        lean((other ? .046 : -.02) + breathe * .024 + stride * .1)
        nod(.045 - attention * .09 + breathe * .025 + gesture * .065)
        lookTowards(Math.sin(phase * .7) * (.085 - attention * .065))
        return Math.abs(Math.sin(gait)) * walking * .021
      }
      pose(0, 0, false, 0)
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
