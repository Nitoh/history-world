import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import asset from '../assets/fishmonger/villager.glb?url'

export interface MarketAppearance {
  face: [number, number, number]
  dress?: boolean
  stern?: boolean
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
    let skirt: THREE.Mesh | undefined
    if (look.dress) {
      const profile = [[.34,.13],[.31,.26],[.27,.48],[.23,.69],[.195,.84],[.16,.97]]
      const cloth = new THREE.MeshStandardMaterial({color: look.tunic, roughness: .95, side: THREE.DoubleSide})
      const geometry = new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r,y)), 48)
      const points = geometry.getAttribute('position')
      for (let i=0;i<points.count;i++) {
        const x=points.getX(i), z=points.getZ(i), y=points.getY(i)
        const pleat=1 + .065 * Math.cos(12*Math.atan2(z,x)) * (1-y)
        points.setXYZ(i,x*pleat,y,z*.81*pleat)
      }
      geometry.computeVertexNormals()
      skirt = new THREE.Mesh(geometry, cloth)
      skirt.scale.set(...look.size)
      person.add(skirt)
    }
    const head = character.getObjectByName('Head')!
    if (look.dress) {
      const fabric = new THREE.PlaneGeometry(1, 1, 36, 18)
      const vertices = fabric.getAttribute('position')
      for (let i = 0; i < vertices.count; i++) {
        const across = vertices.getX(i) + .5
        const down = .5 - vertices.getY(i)
        const angle = .99 + across * (2 * Math.PI - 1.98)
        const width = .085 + .079 * Math.sin(down * Math.PI * .72)
        const fold = .007 * down * Math.cos(angle * 11)
        vertices.setXYZ(i, Math.sin(angle) * (width + fold),
          1.765 - down * .36, -.036 + Math.cos(angle) * (width + fold))
      }
      fabric.computeVertexNormals()
      const veil = new THREE.Mesh(fabric, new THREE.MeshStandardMaterial({
        color: look.cape, roughness: .92, side: THREE.DoubleSide,
      }))
      veil.scale.set(...look.size)
      person.add(veil)
      person.updateMatrixWorld(true)
      head.attach(veil)
    }
    if (look.hat && !look.dress) {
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
      if (skirt) skirt.rotation.z = .035 * stride * Math.sin(phase)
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
