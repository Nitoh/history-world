import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import asset from '../assets/fishmonger/villager.glb?url'

export interface MarketAppearance {
  cape: number
  tunic: number
  hair: number
  hat?: 'cap' | 'hood' | 'helmet'
  size: [number, number, number]
}

export async function loadMarketCharacters() {
  const { scene: template, animations } = await new GLTFLoader().loadAsync(asset)
  const walk = THREE.AnimationClip.findByName(animations, 'walk')
  if (!walk) throw new Error('Missing market character walk animation')
  return (look: MarketAppearance, speaking: () => boolean) => {
    const person = new THREE.Group()
    const character = clone(template)
    character.scale.set(...look.size)
    person.add(character)
    character.updateMatrixWorld(true)
    character.traverse(object => {
      if (!(object instanceof THREE.SkinnedMesh)) return
      const material = (object.material as THREE.MeshStandardMaterial).clone()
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
      object.material = material
      object.receiveShadow = true
    })
    const head = character.getObjectByName('Head')!
    if (look.hat) {
      const metal = look.hat === 'helmet'
      const crown = metal ? .156 : .136
      const profile = [[.027, 0], [crown, 0], [crown, .018], [.109, .040],
        [.096, .091], [.062, .132], [0, .15]]
      const hat = new THREE.Mesh(new THREE.LatheGeometry(
        profile.map(([r, y]) => new THREE.Vector2(r, y)), 32),
      new THREE.MeshStandardMaterial({
        color: metal ? look.tunic : look.cape, metalness: metal ? .82 : 0, roughness: metal ? .44 : .9,
        side: THREE.DoubleSide,
      }))
      hat.position.set(0, 1.621 * look.size[1], -.017)
      hat.scale.z = 1.07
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
      const speech = conversation * (.5 + .5 * Math.sin(phase * 1.65))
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
